package si.motoservice.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.LocalDate
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.Profile
import si.motoservice.app.data.Service
import si.motoservice.app.ui.theme.*

private data class Entry(val motorcycle: Motorcycle, val service: Service) {
    val name = "${motorcycle.make} ${motorcycle.model}"
}

/** Vsi servisi vseh lastnikovih motociklov, najnovejši prvi. */
private suspend fun allServices(api: MotoApi): List<Entry> = coroutineScope {
    api.motorcycles()
        .map { motorcycle -> async { api.services(motorcycle.id).map { Entry(motorcycle, it) } } }
        .awaitAll()
        .flatten()
        .sortedByDescending { it.service.date }
}

@Composable
private fun PageTitle(text: String) {
    Text(text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
}

@Composable
internal fun HistoryScreen(api: MotoApi, modifier: Modifier = Modifier) {
    val load = rememberLoad(Unit) { allServices(api) }
    val entries = load.data
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { PageTitle("Zgodovina") }
        if (entries == null) {
            item { LoadState(load) }
        } else {
            if (entries.isEmpty()) item { Text("Ni še nobenega servisa.", color = Muted) }
            itemsIndexed(entries, key = { _, it -> it.service.id }) { index, entry ->
                ServiceEntry(entry.service, latest = index == 0, motorcycleName = entry.name)
            }
        }
    }
}

@Composable
internal fun CostsScreen(api: MotoApi, modifier: Modifier = Modifier) {
    val load = rememberLoad(Unit) { allServices(api) }
    val entries = load.data
    var chosenYear by remember { mutableStateOf<Int?>(null) }
    var chosenName by remember { mutableStateOf<String?>(null) }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { PageTitle("Stroški") }
        if (entries == null) {
            item { LoadState(load) }
            return@LazyColumn
        }
        val years = entries.map { it.service.date.take(4).toInt() }.distinct()
        val year = chosenYear ?: years.maxOrNull() ?: LocalDate.now().year
        val inYear = entries.filter {
            it.service.date.take(4).toInt() == year && (chosenName == null || it.name == chosenName)
        }
        val total = inYear.sumOf { it.service.totalPrice ?: 0.0 }
        val months = (1..12).map { month ->
            inYear.filter { it.service.date.substring(5, 7).toInt() == month }
                .sumOf { it.service.totalPrice ?: 0.0 }
        }
        val categories = inYear.flatMap { it.service.items }
            .groupBy { it.serviceType.category }
            .map { (category, items) -> category to items.sumOf { it.price ?: 0.0 } }
            .filter { it.second > 0 }
            .sortedByDescending { it.second }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Dropdown(
                    selected = "Leto $year",
                    options = years.ifEmpty { listOf(year) },
                    label = { it.toString() },
                    onSelect = { chosenYear = it },
                    modifier = Modifier.weight(1f),
                )
                Dropdown(
                    selected = chosenName ?: "Vsi motocikli",
                    options = listOf("") + entries.map { it.name }.distinct(),
                    label = { it.ifEmpty { "Vsi motocikli" } },
                    onSelect = { chosenName = it.ifEmpty { null } },
                    modifier = Modifier.weight(1.3f),
                )
            }
        }
        item {
            WhiteCard {
                Text("Skupaj v letu $year", color = Muted)
                Text(money(total), style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
                inYear.groupBy { it.name }.forEach { (name, list) ->
                    Text("$name · ${money(list.sumOf { it.service.totalPrice ?: 0.0 })}", color = Muted)
                }
            }
        }
        item { MonthChart(months) }
        if (categories.isNotEmpty()) {
            item { CategoryChart(categories) }
        }
    }
}

@Composable
private fun MonthChart(months: List<Double>) {
    val max = months.max().coerceAtLeast(1.0)
    WhiteCard {
        Text("Po mesecih (€)", fontWeight = FontWeight.Bold)
        Row(
            Modifier.fillMaxWidth().padding(top = 12.dp).height(170.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
            verticalAlignment = Alignment.Bottom,
        ) {
            months.forEachIndexed { index, value ->
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                    if (value > 0) Text(number(Math.round(value).toDouble()), fontSize = 10.sp, color = Muted)
                    Box(
                        Modifier.fillMaxWidth()
                            .height((120 * value / max).dp)
                            .clip(RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp))
                            .background(Rust),
                    )
                    Text("JFMAMJJASOND"[index].toString(), fontSize = 11.sp, color = Muted)
                }
            }
        }
    }
}

@Composable
private fun CategoryChart(categories: List<Pair<String, Double>>) {
    val max = categories.first().second
    WhiteCard {
        Text("Po vrsti posega", fontWeight = FontWeight.Bold)
        categories.forEach { (category, value) ->
            Row(Modifier.padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(category, Modifier.weight(1f), color = Muted)
                Box(Modifier.weight(1.4f).height(10.dp).clip(RoundedCornerShape(5.dp)).background(Page)) {
                    Box(Modifier.fillMaxWidth((value / max).toFloat()).fillMaxHeight().background(Blue))
                }
                Text(money(value), Modifier.padding(start = 12.dp), fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
internal fun ProfileScreen(profile: Profile, onLogout: () -> Unit, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        PageTitle("Profil")
        WhiteCard {
            Text("${profile.firstName} ${profile.lastName}", fontWeight = FontWeight.Bold)
            Text(profile.email, color = Muted)
            profile.workshopName?.let { Text(it, color = Muted) }
        }
        OutlinedButton(
            onClick = onLogout,
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = MaterialTheme.shapes.medium,
        ) {
            Text("Odjava")
        }
    }
}
