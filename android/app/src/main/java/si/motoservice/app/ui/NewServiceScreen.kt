package si.motoservice.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import si.motoservice.app.R
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.NewService
import si.motoservice.app.data.NewServiceItem
import si.motoservice.app.data.ServiceType
import si.motoservice.app.ui.theme.*

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun NewServiceScreen(
    api: MotoApi,
    isOwner: Boolean,
    initialMotorcycleId: String?,
    onDone: () -> Unit,
) {
    val load = rememberLoad(Unit) {
        coroutineScope {
            val motorcycles = async { if (isOwner) api.motorcycles() else api.workshopMotorcycles() }
            val types = async { api.serviceTypes() }
            motorcycles.await() to types.await()
        }
    }
    val motorcycles = load.data?.first.orEmpty()
    val types = load.data?.second.orEmpty()

    var motorcycleId by remember { mutableStateOf(initialMotorcycleId) }
    val motorcycle = motorcycles.find { it.id == motorcycleId } ?: motorcycles.firstOrNull()
    var date by remember { mutableStateOf(LocalDate.now()) }
    var km by remember { mutableStateOf("") }
    var hours by remember { mutableStateOf("") }
    var price by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    val selected = remember { mutableStateListOf<ServiceType>() }
    var error by remember { mutableStateOf<String?>(null) }
    var saving by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    fun save(target: Motorcycle) {
        val kmValue = km.trim().toIntOrNull()
        val hoursValue = hours.toDecimalOrNull()
        val priceValue = price.toDecimalOrNull()
        if ((km.isNotBlank() && kmValue == null) ||
            (hours.isNotBlank() && hoursValue == null) ||
            (price.isNotBlank() && priceValue == null)
        ) {
            error = "Vpiši veljavno število (kilometri so celo število)."
            return
        }
        // API ima ceno na postavki, obrazec pa eno: vpiše se k prvi.
        val items = selected.mapIndexed { index, type ->
            NewServiceItem(type.id, price = if (index == 0) priceValue else null)
        }
        saving = true
        error = null
        scope.launch {
            error = submit {
                api.addService(
                    target.id,
                    NewService(date.toString(), kmValue, hoursValue, items, note.trim().ifEmpty { null }),
                )
            }
            saving = false
            if (error == null) onDone()
        }
    }

    Scaffold(
        modifier = Modifier.imePadding(),
        topBar = { TopBar("Nov servis", onDone, R.drawable.ic_close) },
        bottomBar = {
            Surface(color = Color.White, shadowElevation = 4.dp) {
                Column(Modifier.navigationBarsPadding().padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    nextHint(selected.firstOrNull(), date, km.trim().toIntOrNull())?.let {
                        Text(it, color = Muted, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
                        Spacer(Modifier.height(8.dp))
                    }
                    Button(
                        onClick = { motorcycle?.let { save(it) } },
                        enabled = !saving && motorcycle != null && selected.isNotEmpty(),
                        modifier = Modifier.fillMaxWidth().height(52.dp),
                        shape = MaterialTheme.shapes.medium,
                    ) {
                        Text(if (saving) "Shranjujem…" else "Shrani servis")
                    }
                }
            }
        },
    ) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (load.data == null) {
                LoadState(load)
                return@Column
            }
            if (motorcycle == null) {
                Text("Ni motocikla, za katerega bi vpisal servis.")
                return@Column
            }
            Text("Motocikel", style = MaterialTheme.typography.labelLarge)
            Dropdown(
                selected = name(motorcycle),
                options = motorcycles,
                label = ::name,
                onSelect = { motorcycleId = it.id },
            )
            Text("Vrsta posega (izberi več)", style = MaterialTheme.typography.labelLarge)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                types.forEach { type ->
                    val checked = type in selected
                    FilterChip(
                        selected = checked,
                        onClick = { if (checked) selected.remove(type) else selected.add(type) },
                        label = { Text(if (checked) "✓ ${type.name}" else type.name) },
                    )
                }
            }
            DateField(date) { date = it }
            NumberField(km, { km = it }, "Števec (km), zdaj ${motorcycle.currentKm}")
            if (motorcycle.hasHourMeter) {
                NumberField(hours, { hours = it }, "Ure motorja")
            }
            NumberField(price, { price = it }, "Strošek (€)")
            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                label = { Text("Opomba (neobvezno)") },
                modifier = Modifier.fillMaxWidth(),
            )
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        }
    }
}

private fun name(motorcycle: Motorcycle) =
    listOfNotNull("${motorcycle.make} ${motorcycle.model}", motorcycle.plate?.ifBlank { null }).joinToString(" · ")

/** Predogled naslednjega roka za prvo izbrano vrsto. */
private fun nextHint(type: ServiceType?, date: LocalDate, current: Int?): String? {
    if (type == null) return null
    val parts = listOfNotNull(
        if (current != null && type.intervalKm != null) "pri ${km(current + type.intervalKm)}" else null,
        type.intervalMonths?.let {
            date.plusMonths(it.toLong()).format(DateTimeFormatter.ofPattern("d. M. yyyy"))
        },
    )
    if (parts.isEmpty()) return null
    return "Naslednji rok (${type.name.lowercase()}): ${parts.joinToString(" ali ")}"
}
