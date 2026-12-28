package si.motoservice.app.data

import java.util.concurrent.TimeUnit
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import retrofit2.HttpException
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory

private const val BASE_URL = "https://motoservice-api.onrender.com/api/v1/"

class ApiClient(private val tokenStore: TokenStore) {
    private val json = Json { ignoreUnknownKeys = true }

    private val plainHttp = OkHttpClient.Builder()
        .connectTimeout(90, TimeUnit.SECONDS)
        .readTimeout(90, TimeUnit.SECONDS)
        .build()

    // Ločen klient brez avtentikatorja, da se osvežitev ne zacikla.
    private val authApi: MotoApi = retrofit(plainHttp)

    private val http = plainHttp.newBuilder()
        .authenticator { _, response -> refreshAndRetry(response) }
        .addInterceptor { chain ->
            val token = runBlocking { tokenStore.accessToken() }
            val request = chain.request().newBuilder()
            if (token != null) request.header("Authorization", "Bearer $token")
            chain.proceed(request.build())
        }
        .build()

    val api: MotoApi = retrofit(http)

    private fun retrofit(client: OkHttpClient): MotoApi = Retrofit.Builder()
        .baseUrl(BASE_URL)
        .client(client)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()
        .create(MotoApi::class.java)

    /** Ob 401 osveži žeton in ponovi klic (največ enkrat). */
    @Synchronized
    private fun refreshAndRetry(response: Response): Request? = runBlocking {
        val request = response.request
        if ("/auth/" in request.url.encodedPath || response.priorResponse != null) {
            return@runBlocking null
        }

        fun retry(token: String) =
            request.newBuilder().header("Authorization", "Bearer $token").build()

        // Drug klic je žeton morda že osvežil.
        val current = tokenStore.accessToken()
        if (current != null && request.header("Authorization") != "Bearer $current") {
            return@runBlocking retry(current)
        }

        val refreshToken = tokenStore.refreshToken() ?: return@runBlocking null
        try {
            val token = authApi.refresh(RefreshRequest(refreshToken)).accessToken
            tokenStore.saveAccess(token)
            retry(token)
        } catch (e: HttpException) {
            if (e.code() == 401) tokenStore.clear()
            null
        }
    }
}
