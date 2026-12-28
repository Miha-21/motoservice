package si.motoservice.app.data

import java.util.concurrent.TimeUnit
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory

private const val BASE_URL = "https://motoservice-api.onrender.com/api/v1/"

class ApiClient(private val tokenStore: TokenStore) {
    private val json = Json { ignoreUnknownKeys = true }

    private val http = OkHttpClient.Builder()
        .connectTimeout(90, TimeUnit.SECONDS)
        .readTimeout(90, TimeUnit.SECONDS)
        .addInterceptor { chain ->
            val token = runBlocking { tokenStore.accessToken() }
            val request = chain.request().newBuilder()
            if (token != null) request.header("Authorization", "Bearer $token")
            chain.proceed(request.build())
        }
        .build()

    val api: MotoApi = Retrofit.Builder()
        .baseUrl(BASE_URL)
        .client(http)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()
        .create(MotoApi::class.java)
}