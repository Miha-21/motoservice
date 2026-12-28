package si.motoservice.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import si.motoservice.app.R
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.MotorcycleInput

/** Dodajanje (`motorcycle == null`) in urejanje motocikla. */
@Composable
internal fun MotorcycleFormScreen(api: MotoApi, motorcycle: Motorcycle?, onDone: () -> Unit) {
    var make by remember { mutableStateOf(motorcycle?.make.orEmpty()) }
    var model by remember { mutableStateOf(motorcycle?.model.orEmpty()) }
    var year by remember { mutableStateOf(motorcycle?.year?.toString().orEmpty()) }
    var plate by remember { mutableStateOf(motorcycle?.plate.orEmpty()) }
    var vin by remember { mutableStateOf(motorcycle?.vin.orEmpty()) }
    var hasHours by remember { mutableStateOf(motorcycle?.hasHourMeter ?: false) }
    var initialKm by remember { mutableStateOf("") }
    var initialHours by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var saving by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    fun save() {
        val yearValue = year.trim().toIntOrNull()
        val kmValue = initialKm.trim().toIntOrNull()
        val hoursValue = if (hasHours) initialHours.toDecimalOrNull() else null
        if (yearValue == null ||
            (initialKm.isNotBlank() && kmValue == null) ||
            (hasHours && initialHours.isNotBlank() && hoursValue == null)
        ) {
            error = "Preveri letnik in stanje števca."
            return
        }
        val input = MotorcycleInput(
            make, model, yearValue, hasHours,
            plate = plate, vin = vin, initialKm = kmValue, initialHours = hoursValue,
        )
        saving = true
        error = null
        scope.launch {
            error = submit {
                if (motorcycle == null) api.addMotorcycle(input) else api.updateMotorcycle(motorcycle.id, input)
            }
            saving = false
            if (error == null) onDone()
        }
    }

    Scaffold(
        modifier = Modifier.imePadding(),
        topBar = {
            TopBar(if (motorcycle == null) "Nov motocikel" else "Uredi motocikel", onDone, R.drawable.ic_close)
        },
    ) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Field(make, { make = it }, "Znamka")
            Field(model, { model = it }, "Model")
            NumberField(year, { year = it }, "Letnik")
            Field(plate, { plate = it }, "Registracija (neobvezno)")
            Field(vin, { vin = it }, "Številka šasije (neobvezno)")
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Ima števec ur", Modifier.weight(1f))
                Switch(checked = hasHours, onCheckedChange = { hasHours = it })
            }
            if (motorcycle == null) {
                NumberField(initialKm, { initialKm = it }, "Trenutni kilometri")
                if (hasHours) NumberField(initialHours, { initialHours = it }, "Trenutne ure motorja")
            }
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            Button(
                onClick = ::save,
                enabled = !saving && make.isNotBlank() && model.isNotBlank() && year.isNotBlank(),
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = MaterialTheme.shapes.medium,
            ) {
                Text(if (saving) "Shranjujem…" else "Shrani")
            }
        }
    }
}

@Composable
private fun Field(value: String, onChange: (String) -> Unit, label: String) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
    )
}
