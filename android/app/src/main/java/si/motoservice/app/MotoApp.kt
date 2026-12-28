package si.motoservice.app

import android.app.Application
import si.motoservice.app.data.ApiClient
import si.motoservice.app.data.TokenStore

class MotoApp : Application() {
    val tokenStore by lazy { TokenStore(this) }
    val client by lazy { ApiClient(tokenStore) }
}