package si.motoservice.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import si.motoservice.app.data.Service
import si.motoservice.app.ui.theme.*

@Composable
internal fun ServiceEntry(service: Service, latest: Boolean, motorcycleName: String? = null) {
    Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min)) {
        Column(Modifier.width(24.dp).fillMaxHeight()) {
            Spacer(Modifier.height(20.dp))
            Box(Modifier.size(12.dp).clip(CircleShape).background(if (latest) Rust else Muted))
            Box(Modifier.padding(start = 5.dp).width(2.dp).weight(1f).background(Line))
        }
        WhiteCard {
            Row {
                Text(
                    service.items.joinToString(", ") { it.serviceType.name },
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.weight(1f).padding(end = 8.dp),
                )
                service.totalPrice?.let { Text(money(it), fontWeight = FontWeight.Bold) }
            }
            val details = listOfNotNull(
                motorcycleName,
                date(service.date),
                service.km?.let { km(it) },
                service.engineHours?.let { "${number(it)} h" },
            ) + service.items.mapNotNull { it.parts?.ifBlank { null } }
            Text(details.joinToString(" · "), color = Muted, style = MaterialTheme.typography.bodyMedium)
            service.note?.takeIf { it.isNotBlank() }?.let {
                Text(it, color = Muted, style = MaterialTheme.typography.bodyMedium)
            }
            Spacer(Modifier.height(8.dp))
            val workshop = service.addedBy.workshopName
            if (workshop != null) {
                Tag("Vnesla delavnica $workshop", BlueSoft, Blue)
            } else {
                Tag("Vnesel lastnik", Page, Ink)
            }
        }
    }
}
