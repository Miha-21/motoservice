package si.motoservice.app.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.Profile
import si.motoservice.app.ui.theme.*

@Composable
internal fun WorkshopScreen(
    api: MotoApi,
    profile: Profile,
    onOpen: (Motorcycle) -> Unit,
    onAddService: (Motorcycle) -> Unit,
    modifier: Modifier = Modifier,
) {
    val load = rememberLoad(Unit) { api.workshopMotorcycles() }
    var query by remember { mutableStateOf("") }
    val all = load.data

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item {
            Column {
                Tag("Serviser", BlueSoft, Blue)
                Text(
                    profile.workshopName ?: "Delavnica",
                    style = MaterialTheme.typography.headlineMedium,
                    fontWeight = FontWeight.Bold,
                )
            }
        }
        item {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Išči po registraciji ali motociklu") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
        }
        if (all == null) {
            item { LoadState(load) }
        } else {
            val list = all.filter {
                "${it.make} ${it.model} ${it.plate.orEmpty()}".contains(query.trim(), ignoreCase = true)
            }
            item { SectionTitle("Motocikli strank (${list.size})") }
            items(list, key = { it.id }) { motorcycle ->
                WhiteCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f).clickable { onOpen(motorcycle) }.padding(end = 8.dp)) {
                            Text(
                                listOfNotNull("${motorcycle.make} ${motorcycle.model}", motorcycle.plate?.ifBlank { null })
                                    .joinToString(" · "),
                                fontWeight = FontWeight.Bold,
                            )
                            val info = motorcycle.nextDue?.let { "${it.name.lowercase()} ${dueText(it)}" }
                                ?: motorcycle.accessValidUntil?.let { "dostop do ${date(it)}" }
                            info?.let { Text(it, color = Muted, style = MaterialTheme.typography.bodyMedium) }
                        }
                        FilledTonalButton(
                            onClick = { onAddService(motorcycle) },
                            shape = MaterialTheme.shapes.medium,
                        ) {
                            Text("Vpiši poseg")
                        }
                    }
                }
            }
        }
    }
}
