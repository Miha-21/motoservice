package si.motoservice.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import java.io.IOException
import kotlin.math.abs
import kotlinx.coroutines.launch
import retrofit2.HttpException
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.NextDue
import si.motoservice.app.data.TokenStore

class MotorcyclesViewModel(private val api: MotoApi, private val store: TokenStore) : ViewModel() {
    var motorcycles by mutableStateOf<List<Motorcycle>?>(null)
        private set
    var error by mutableStateOf<String?>(null)
        private set
    var loading by mutableStateOf(false)
        private set

    fun load() {
        viewModelScope.launch {
            loading = true
            error = null
            // Po ponovni prijavi ne smejo ostati vidni podatki prejšnjega uporabnika.
            motorcycles = null
            try {
                motorcycles = api.motorcycles()
            } catch (e: HttpException) {
                error = if (e.code() == 403) "Aplikacija je namenjena lastnikom motociklov."
                else "Napaka strežnika (${e.code()})."
            } catch (e: IOException) {
                error = "Ni povezave s strežnikom. $e"
            } finally {
                loading = false
            }
        }
    }

    fun logout() {
        viewModelScope.launch {
            motorcycles = null
            store.clear()
        }
    }
}

@Composable
fun MotorcyclesScreen(
    api: MotoApi,
    store: TokenStore,
    onOpen: (Motorcycle) -> Unit,
    modifier: Modifier = Modifier,
) {
    val vm = viewModel { MotorcyclesViewModel(api, store) }
    LaunchedEffect(Unit) { vm.load() }

    Column(modifier = modifier.fillMaxSize().padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                "Moji motocikli",
                style = MaterialTheme.typography.headlineSmall,
                modifier = Modifier.weight(1f),
            )
            TextButton(onClick = vm::load, enabled = !vm.loading) { Text("Osveži") }
            TextButton(onClick = vm::logout) { Text("Odjava") }
        }

        val list = vm.motorcycles
        when {
            vm.loading -> CircularProgressIndicator(Modifier.align(Alignment.CenterHorizontally))
            vm.error != null -> Text(vm.error.orEmpty(), color = MaterialTheme.colorScheme.error)
            list != null && list.isEmpty() -> Text("Nimaš še nobenega motocikla.")
            list != null -> LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(list, key = { it.id }) { motorcycle ->
                    MotorcycleCard(motorcycle, onClick = { onOpen(motorcycle) })
                }
            }
        }
    }
}

@Composable
private fun MotorcycleCard(motorcycle: Motorcycle, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                "${motorcycle.make} ${motorcycle.model}",
                style = MaterialTheme.typography.titleMedium,
            )
            Text(listOfNotNull(motorcycle.year.toString(), motorcycle.plate).joinToString(" · "))
            val hours = motorcycle.currentHours?.let { "${number(it)} h" }
            Text(listOfNotNull("${motorcycle.currentKm} km", hours).joinToString(" · "))
            motorcycle.nextDue?.let { NextDueRow(it) }
        }
    }
}

@Composable
internal fun NextDueRow(due: NextDue) {
    val (label, color) = when (due.status) {
        "OVERDUE" -> "ZAMUDA" to Color(0xFFC62828)
        "SOON" -> "KMALU" to Color(0xFFEF6C00)
        else -> "V REDU" to Color(0xFF2E7D32)
    }
    Spacer(Modifier.height(4.dp))
    Surface(color = color, contentColor = Color.White, shape = MaterialTheme.shapes.small) {
        Text(
            label,
            style = MaterialTheme.typography.labelMedium,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
        )
    }
    Text(due.name)
    val remaining = listOfNotNull(
        due.remainingKm?.let { remaining(it, "km") },
        due.remainingHours?.let { remaining(it, "h") },
        due.remainingDays?.let { remaining(it, "dni") },
    ).joinToString(" · ")
    Text(remaining, style = MaterialTheme.typography.bodySmall)
}

internal fun remaining(value: Double, unit: String) =
    if (value < 0) "${number(abs(value))} $unit čez rok" else "še ${number(value)} $unit"

internal fun number(value: Double) =
    if (value % 1.0 == 0.0) value.toLong().toString() else "%.1f".format(value)
