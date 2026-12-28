package si.motoservice.app.data

import kotlinx.serialization.Serializable
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path

@Serializable
data class LoginRequest(val email: String, val password: String)

@Serializable
data class Tokens(val accessToken: String, val refreshToken: String)

@Serializable
data class RefreshRequest(val refreshToken: String)

@Serializable
data class AccessToken(val accessToken: String)

@Serializable
data class NextDue(
    val serviceTypeId: String,
    val name: String,
    val status: String,   // OK, SOON, OVERDUE
    val remainingKm: Double? = null,
    val remainingHours: Double? = null,
    val remainingDays: Double? = null,
)

@Serializable
data class Motorcycle(
    val id: String,
    val make: String,
    val model: String,
    val year: Int,
    val plate: String? = null,
    val hasHourMeter: Boolean,
    val currentKm: Int,
    val currentHours: Double? = null,
    val nextDue: NextDue? = null,
)

@Serializable
data class ServiceType(val id: String, val name: String, val category: String)

@Serializable
data class ServiceItem(
    val id: String,
    val serviceType: ServiceType,
    val parts: String? = null,
    val price: Double? = null,
)

@Serializable
data class ServiceAuthor(
    val firstName: String,
    val lastName: String,
    val workshopName: String? = null,
)

@Serializable
data class Service(
    val id: String,
    val date: String,
    val km: Int? = null,
    val engineHours: Double? = null,
    val note: String? = null,
    val addedBy: ServiceAuthor,
    val items: List<ServiceItem>,
    val totalPrice: Double? = null,
)

interface MotoApi {
    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): Tokens

    @POST("auth/refresh")
    suspend fun refresh(@Body body: RefreshRequest): AccessToken

    @GET("motorcycles")
    suspend fun motorcycles(): List<Motorcycle>

    @GET("motorcycles/{id}/schedule")
    suspend fun schedule(@Path("id") motorcycleId: String): List<NextDue>

    @GET("motorcycles/{id}/services")
    suspend fun services(@Path("id") motorcycleId: String): List<Service>
}