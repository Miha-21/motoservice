package si.motoservice.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.TokenStore

private enum class Form { READING, SERVICE }

/** Zasloni za prijavljenega uporabnika: seznam, podrobnosti in obrazca za vnos. */
@Composable
fun HomeScreen(api: MotoApi, store: TokenStore, modifier: Modifier = Modifier) {
    var selected by remember { mutableStateOf<Motorcycle?>(null) }
    var form by remember { mutableStateOf<Form?>(null) }
    val motorcycle = selected

    if (motorcycle == null) {
        MotorcyclesScreen(api, store, onOpen = { selected = it }, modifier = modifier)
        return
    }

    BackHandler { if (form != null) form = null else selected = null }
    val closeForm = { form = null }

    when (form) {
        Form.READING -> NewReadingScreen(api, motorcycle, closeForm, modifier)
        Form.SERVICE -> NewServiceScreen(api, motorcycle, closeForm, modifier)
        null -> MotorcycleDetailScreen(
            api,
            motorcycle,
            onBack = { selected = null },
            onAddReading = { selected = it; form = Form.READING },
            onAddService = { selected = it; form = Form.SERVICE },
            modifier = modifier,
        )
    }
}
