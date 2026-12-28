package si.motoservice.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import si.motoservice.app.R
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.NextDue
import si.motoservice.app.data.Profile
import si.motoservice.app.ui.theme.*

@Composable
internal fun MotorcyclesScreen(
    api: MotoApi,
    profile: Profile,
    onOpen: (Motorcycle) -> Unit,
    onAdd: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val load = rememberLoad(Unit) { api.motorcycles() }
    val list = load.data

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 20.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Column {
                Text("Pozdravljen, ${profile.firstName}", color = Muted)
                Text(
                    "Moji motocikli",
                    style = MaterialTheme.typography.headlineMedium,
                    fontWeight = FontWeight.Bold,
                )
            }
        }
        if (list == null) {
            item { LoadState(load) }
        } else {
            val overdue = list.filter { it.nextDue?.status == "OVERDUE" }
            if (overdue.isNotEmpty()) {
                item { OverdueBanner(overdue) }
            }
            items(list, key = { it.id }) { MotorcycleCard(it, onClick = { onOpen(it) }) }
            item {
                OutlinedButton(
                    onClick = onAdd,
                    modifier = Modifier.fillMaxWidth().height(56.dp),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, Line),
                ) {
                    Text("+  Dodaj motocikel", color = Ink)
                }
            }
        }
    }
}

@Composable
private fun OverdueBanner(overdue: List<Motorcycle>) {
    val count = overdue.size
    val title = when (count % 100) {
        1 -> "$count servis je zapadel"
        2 -> "$count servisa sta zapadla"
        3, 4 -> "$count servisi so zapadli"
        else -> "$count servisov je zapadlo"
    }
    val first = overdue.first()
    val due = first.nextDue ?: return
    Row(
        Modifier.fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(OverdueSoft)
            .border(1.dp, OverdueColor.copy(alpha = 0.3f), RoundedCornerShape(14.dp))
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Icon(painterResource(R.drawable.ic_warning), contentDescription = null, tint = OverdueColor)
        Column {
            Text(title, color = OverdueColor, fontWeight = FontWeight.Bold)
            Text(
                "${first.make} ${first.model} · ${due.name.lowercase()}, ${dueText(due)}",
                color = OverdueColor,
                style = MaterialTheme.typography.bodyMedium,
            )
        }
    }
}

@Composable
private fun MotorcycleCard(motorcycle: Motorcycle, onClick: () -> Unit) {
    WhiteCard(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(56.dp).clip(RoundedCornerShape(14.dp)).background(RustSoft),
                contentAlignment = Alignment.Center,
            ) {
                Icon(painterResource(R.drawable.ic_moto), contentDescription = null, tint = Rust)
            }
            Column(Modifier.weight(1f).padding(horizontal = 14.dp)) {
                Text(
                    "${motorcycle.make} ${motorcycle.model}",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                )
                val meter = motorcycle.currentHours?.let { "${number(it)} h motorja" } ?: km(motorcycle.currentKm)
                Text(
                    listOfNotNull(motorcycle.year.toString(), motorcycle.plate?.ifBlank { null }, meter)
                        .joinToString(" · "),
                    color = Muted,
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
            Icon(painterResource(R.drawable.ic_chevron), contentDescription = null, tint = Muted)
        }
        motorcycle.nextDue?.let { NextDueBox(it) }
    }
}

@Composable
private fun NextDueBox(due: NextDue) {
    val color = when (due.status) {
        "OVERDUE" -> OverdueColor
        "SOON" -> SoonColor
        else -> OkColor
    }
    Column(
        Modifier.padding(top = 14.dp)
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(Page)
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                "Naslednji: ${due.name.lowercase()}",
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.weight(1f).padding(end = 8.dp),
            )
            StatusTag(due.status)
        }
        // `worst` je preostali delež intervala, vrstica kaže porabljenega.
        val used = (1.0 - due.worst).coerceIn(0.0, 1.0).toFloat()
        Box(Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)).background(Line)) {
            Box(Modifier.fillMaxWidth(used).fillMaxHeight().background(color))
        }
        Text(dueText(due), color = Muted, style = MaterialTheme.typography.bodyMedium)
    }
}
