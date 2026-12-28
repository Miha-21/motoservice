package si.motoservice.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import java.io.IOException
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import retrofit2.HttpException
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.NextDue
import si.motoservice.app.data.Service

data class MotorcycleDetails(
    val motorcycle: Motorcycle,
    val schedule: List<NextDue>,
    val services: List<Service>,
)

class MotorcycleDetailViewModel(private val api: MotoApi, private val id: String) : ViewModel() {
    var details by mutableStateOf<MotorcycleDetails?>(null)
        private set
    var error by mutableStateOf<String?>(null)
        private set

    fun load() {
        viewModelScope.launch {
            error = null
            details = null
            try {
                details = coroutineScope {
                    val motorcycle = async { api.motorcycle(id) }
                    val schedule = async { api.schedule(id) }
                    val services = async { api.services(id) }
                    MotorcycleDetails(motorcycle.await(), schedule.await(), services.await())
                }
            } catch (e: HttpException) {
                error = "Napaka strežnika (${e.code()})."
            } catch (e: IOException) {
                error = "Ni povezave s strežnikom."
            }
        }
    }
}

@Composable
fun MotorcycleDetailScreen(
    api: MotoApi,
    motorcycle: Motorcycle,
    onBack: () -> Unit,
    onAddReading: (Motorcycle) -> Unit,
    onAddService: (Motorcycle) -> Unit,
    modifier: Modifier = Modifier,
) {
    val vm = viewModel(key = motorcycle.id) { MotorcycleDetailViewModel(api, motorcycle.id) }
    LaunchedEffect(motorcycle.id) { vm.load() }

    Column(modifier = modifier.fillMaxSize().padding(16.dp)) {
        TextButton(onClick = onBack) { Text("← Nazaj") }
        Text(
            "${motorcycle.make} ${motorcycle.model}",
            style = MaterialTheme.typography.headlineSmall,
        )
        // Po vpisu je stanje na strežniku novejše od tistega s seznama.
        val current = vm.details?.motorcycle ?: motorcycle
        val hours = current.currentHours?.let { "${number(it)} h" }
        Text(listOfNotNull("${current.currentKm} km", hours).joinToString(" · "))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { onAddReading(current) }) { Text("Vpiši števec") }
            Button(onClick = { onAddService(current) }) { Text("Dodaj servis") }
        }
        Spacer(Modifier.height(12.dp))

        val details = vm.details
        val error = vm.error
        when {
            error != null -> {
                Text(error, color = MaterialTheme.colorScheme.error)
                TextButton(onClick = vm::load) { Text("Poskusi znova") }
            }
            details == null -> CircularProgressIndicator(Modifier.align(Alignment.CenterHorizontally))
            else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                item { Text("Naslednji posegi", style = MaterialTheme.typography.titleMedium) }
                items(details.schedule, key = { "due-" + it.serviceTypeId }) { due ->
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(12.dp)) { NextDueRow(due) }
                    }
                }
                item {
                    Spacer(Modifier.height(8.dp))
                    Text("Zgodovina servisov", style = MaterialTheme.typography.titleMedium)
                }
                if (details.services.isEmpty()) {
                    item { Text("Ni še nobenega servisa.") }
                }
                items(details.services, key = { it.id }) { ServiceCard(it) }
            }
        }
    }
}

@Composable
private fun ServiceCard(service: Service) {
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            val meter = listOfNotNull(
                service.km?.let { "$it km" },
                service.engineHours?.let { "${number(it)} h" },
            )
            Text(
                (listOf(date(service.date)) + meter).joinToString(" · "),
                style = MaterialTheme.typography.titleSmall,
            )
            service.items.forEach { item ->
                Text(listOfNotNull(item.serviceType.name, item.parts).joinToString(" – "))
            }
            service.totalPrice?.let { Text("%.2f €".format(it)) }
            service.note?.takeIf { it.isNotBlank() }?.let { Text(it) }
            val author = service.addedBy.workshopName
                ?: "${service.addedBy.firstName} ${service.addedBy.lastName}"
            Text("Vpisal: $author", style = MaterialTheme.typography.bodySmall)
        }
    }
}

private val dateFormat = DateTimeFormatter.ofPattern("d. M. yyyy")

/** API vrne ISO čas, prikažemo samo datum. */
private fun date(iso: String) = LocalDate.parse(iso.take(10)).format(dateFormat)
