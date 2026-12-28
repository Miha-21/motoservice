package si.motoservice.app.data

import kotlinx.serialization.Serializable
import okhttp3.ResponseBody
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Streaming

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
    val worst: Double = 0.0,   // preostali delež intervala, negativen = čez rok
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
    val vin: String? = null,
    val accessValidUntil: String? = null,   // samo na seznamu delavnice
)

@Serializable
data class Profile(
    val email: String,
    val firstName: String,
    val lastName: String,
    val role: String,      // OWNER, WORKSHOP, ADMIN
    val workshopName: String? = null,
)

@Serializable
data class MotorcycleInput(
    val make: String,
    val model: String,
    val year: Int,
    val hasHourMeter: Boolean,
    val plate: String? = null,
    val vin: String? = null,
    val initialKm: Int? = null,
    val initialHours: Double? = null,
)

@Serializable
data class ServiceType(
    val id: String,
    val name: String,
    val category: String,
    val intervalKm: Int? = null,
    val intervalHours: Double? = null,
    val intervalMonths: Int? = null,
)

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

@Serializable
data class NewReading(val date: String, val km: Int? = null, val engineHours: Double? = null)

@Serializable
data class NewServiceItem(val serviceTypeId: String, val parts: String? = null, val price: Double? = null)

@Serializable
data class NewService(
    val date: String,
    val km: Int? = null,
    val engineHours: Double? = null,
    val items: List<NewServiceItem>,
    val note: String? = null,
)

interface MotoApi {
    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): Tokens

    @POST("auth/refresh")
    suspend fun refresh(@Body body: RefreshRequest): AccessToken

    @GET("motorcycles")
    suspend fun motorcycles(): List<Motorcycle>

    @GET("users/me")
    suspend fun me(): Profile

    @GET("workshop/motorcycles")
    suspend fun workshopMotorcycles(): List<Motorcycle>

    @POST("motorcycles")
    suspend fun addMotorcycle(@Body body: MotorcycleInput)

    @PATCH("motorcycles/{id}")
    suspend fun updateMotorcycle(@Path("id") motorcycleId: String, @Body body: MotorcycleInput)

    @Streaming
    @GET("motorcycles/{id}/export.pdf")
    suspend fun exportPdf(@Path("id") motorcycleId: String): ResponseBody

    @GET("motorcycles/{id}")
    suspend fun motorcycle(@Path("id") motorcycleId: String): Motorcycle

    @GET("catalog/service-types")
    suspend fun serviceTypes(): List<ServiceType>

    @POST("motorcycles/{id}/readings")
    suspend fun addReading(@Path("id") motorcycleId: String, @Body body: NewReading)

    @POST("motorcycles/{id}/services")
    suspend fun addService(@Path("id") motorcycleId: String, @Body body: NewService)

    @GET("motorcycles/{id}/schedule")
    suspend fun schedule(@Path("id") motorcycleId: String): List<NextDue>

    @GET("motorcycles/{id}/services")
    suspend fun services(@Path("id") motorcycleId: String): List<Service>
}