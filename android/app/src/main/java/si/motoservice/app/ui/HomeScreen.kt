package si.motoservice.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.TokenStore

/** Zasloni za prijavljenega uporabnika: seznam in podrobnosti. */
@Composable
fun HomeScreen(api: MotoApi, store: TokenStore, modifier: Modifier = Modifier) {
    var selected by remember { mutableStateOf<Motorcycle?>(null) }
    val motorcycle = selected

    if (motorcycle == null) {
        MotorcyclesScreen(api, store, onOpen = { selected = it }, modifier = modifier)
    } else {
        BackHandler { selected = null }
        MotorcycleDetailScreen(api, motorcycle, onBack = { selected = null }, modifier = modifier)
    }
}
