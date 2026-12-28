package si.motoservice.app

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import si.motoservice.app.ui.HomeScreen
import si.motoservice.app.ui.LoginScreen
import si.motoservice.app.ui.theme.MotoServiceTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val bars = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        enableEdgeToEdge(statusBarStyle = bars, navigationBarStyle = bars)
        val app = application as MotoApp
        setContent {
            MotoServiceTheme {
                val loggedIn by app.tokenStore.isLoggedIn.collectAsState(initial = null)
                when (loggedIn) {
                    true -> HomeScreen(app.client.api, app.tokenStore)
                    false -> Scaffold { padding ->
                        LoginScreen(app.client.api, app.tokenStore, Modifier.padding(padding))
                    }
                    null -> {}
                }
            }
        }
    }
}
