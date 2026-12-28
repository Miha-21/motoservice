package si.motoservice.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import kotlinx.coroutines.launch
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.NewReading

@Composable
fun NewReadingScreen(
    api: MotoApi,
    motorcycle: Motorcycle,
    onDone: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var date by remember { mutableStateOf(LocalDate.now()) }
    var km by remember { mutableStateOf("") }
    var hours by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var saving by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    fun save() {
        val kmValue = km.trim().toIntOrNull()
        val hoursValue = hours.toDecimalOrNull()
        if ((km.isNotBlank() && kmValue == null) || (hours.isNotBlank() && hoursValue == null)) {
            error = "Vpiši veljavno število (kilometri so celo število)."
            return
        }
        saving = true
        error = null
        scope.launch {
            error = submit {
                api.addReading(motorcycle.id, NewReading(date.toString(), kmValue, hoursValue))
            }
            saving = false
            if (error == null) onDone()
        }
    }

    Column(
        modifier = modifier.fillMaxSize().systemBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        TextButton(onClick = onDone) { Text("← Prekliči") }
        Text("Stanje števca", style = MaterialTheme.typography.headlineSmall)
        DateField(date) { date = it }
        NumberField(km, { km = it }, "Kilometri (zdaj ${motorcycle.currentKm})")
        if (motorcycle.hasHourMeter) {
            NumberField(hours, { hours = it }, "Ure motorja")
        }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        Button(
            onClick = ::save,
            enabled = !saving && (km.isNotBlank() || hours.isNotBlank()),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(if (saving) "Shranjujem…" else "Shrani")
        }
    }
}
