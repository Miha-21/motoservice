package si.motoservice.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import kotlinx.coroutines.launch
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.NewService
import si.motoservice.app.data.NewServiceItem
import si.motoservice.app.data.ServiceType

private class ItemInput {
    var parts by mutableStateOf("")
    var price by mutableStateOf("")
}

@Composable
fun NewServiceScreen(
    api: MotoApi,
    motorcycle: Motorcycle,
    onDone: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var date by remember { mutableStateOf(LocalDate.now()) }
    var km by remember { mutableStateOf("") }
    var hours by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    var types by remember { mutableStateOf<List<ServiceType>>(emptyList()) }
    val selected = remember { mutableStateMapOf<String, ItemInput>() }
    var error by remember { mutableStateOf<String?>(null) }
    var saving by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) { error = submit { types = api.serviceTypes() } }

    fun save() {
        val kmValue = km.trim().toIntOrNull()
        val hoursValue = hours.toDecimalOrNull()
        val badPrice = selected.values.any { it.price.isNotBlank() && it.price.toDecimalOrNull() == null }
        if ((km.isNotBlank() && kmValue == null) ||
            (hours.isNotBlank() && hoursValue == null) ||
            badPrice
        ) {
            error = "Vpiši veljavno število (kilometri so celo število)."
            return
        }
        val items = selected.map { (id, input) ->
            NewServiceItem(id, input.parts.trim().ifEmpty { null }, input.price.toDecimalOrNull())
        }
        saving = true
        error = null
        scope.launch {
            error = submit {
                api.addService(
                    motorcycle.id,
                    NewService(date.toString(), kmValue, hoursValue, items, note.trim().ifEmpty { null }),
                )
            }
            saving = false
            if (error == null) onDone()
        }
    }

    Column(
        modifier = modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        TextButton(onClick = onDone) { Text("← Prekliči") }
        Text("Nov servis", style = MaterialTheme.typography.headlineSmall)
        DateField(date) { date = it }
        NumberField(km, { km = it }, "Kilometri")
        if (motorcycle.hasHourMeter) {
            NumberField(hours, { hours = it }, "Ure motorja")
        }

        Text("Opravljeni posegi", style = MaterialTheme.typography.titleMedium)
        types.forEach { type ->
            val input = selected[type.id]
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(
                    checked = input != null,
                    onCheckedChange = { checked ->
                        if (checked) selected[type.id] = ItemInput() else selected.remove(type.id)
                    },
                )
                Text(type.name)
            }
            if (input != null) {
                OutlinedTextField(
                    value = input.parts,
                    onValueChange = { input.parts = it },
                    label = { Text("Deli (neobvezno)") },
                    modifier = Modifier.fillMaxWidth(),
                )
                NumberField(input.price, { input.price = it }, "Cena v € (neobvezno)")
            }
        }

        OutlinedTextField(
            value = note,
            onValueChange = { note = it },
            label = { Text("Opomba (neobvezno)") },
            modifier = Modifier.fillMaxWidth(),
        )
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        Button(
            onClick = ::save,
            enabled = !saving && selected.isNotEmpty(),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(if (saving) "Shranjujem…" else "Shrani servis")
        }
    }
}
