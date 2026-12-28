package si.motoservice.app.ui

import androidx.annotation.DrawableRes
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import java.text.NumberFormat
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.abs
import si.motoservice.app.R
import si.motoservice.app.data.NextDue
import si.motoservice.app.ui.theme.*

// ---- Nalaganje

internal class Load<T>(val data: T?, val error: String?, val reload: () -> Unit)

/** Naloži podatke ob prikazu zaslona in ob spremembi ključa. */
@Composable
internal fun <T> rememberLoad(key: Any?, block: suspend () -> T): Load<T> {
    var data by remember(key) { mutableStateOf<T?>(null) }
    var error by remember(key) { mutableStateOf<String?>(null) }
    var attempt by remember { mutableIntStateOf(0) }
    LaunchedEffect(key, attempt) {
        error = null
        error = submit { data = block() }
    }
    return Load(data, error) { attempt++ }
}

@Composable
internal fun LoadState(load: Load<*>) {
    Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
        val error = load.error
        if (error == null) {
            CircularProgressIndicator()
        } else {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(error, color = MaterialTheme.colorScheme.error)
                TextButton(onClick = load.reload) { Text("Poskusi znova") }
            }
        }
    }
}

// ---- Gradniki

@Composable
internal fun WhiteCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = Color.White,
        shadowElevation = 1.dp,
    ) {
        val click = if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier
        Column(click.padding(16.dp), content = content)
    }
}

@Composable
internal fun Tag(text: String, background: Color, color: Color) {
    Text(
        text,
        color = color,
        style = MaterialTheme.typography.labelMedium,
        modifier = Modifier.clip(CircleShape).background(background).padding(horizontal = 10.dp, vertical = 4.dp),
    )
}

@Composable
internal fun StatusTag(status: String) = when (status) {
    "OVERDUE" -> Tag("Zapadlo", OverdueSoft, OverdueColor)
    "SOON" -> Tag("Kmalu", SoonSoft, SoonText)
    else -> Tag("V redu", OkSoft, OkColor)
}

@Composable
internal fun SectionTitle(text: String) {
    Text(
        text,
        style = MaterialTheme.typography.titleMedium,
        fontWeight = FontWeight.Bold,
        modifier = Modifier.padding(top = 8.dp),
    )
}

@Composable
internal fun IconAction(@DrawableRes icon: Int, description: String, onClick: () -> Unit) {
    IconButton(onClick = onClick) { Icon(painterResource(icon), contentDescription = description) }
}

@Composable
internal fun TopBar(
    title: String,
    onBack: () -> Unit,
    @DrawableRes backIcon: Int = R.drawable.ic_back,
    action: @Composable () -> Unit = {},
) {
    Row(
        Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 8.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconAction(backIcon, "Nazaj", onBack)
        Text(
            title,
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.weight(1f),
        )
        action()
    }
}

@Composable
internal fun <T> Dropdown(
    selected: String,
    options: List<T>,
    label: (T) -> String,
    onSelect: (T) -> Unit,
    modifier: Modifier = Modifier,
) {
    var open by remember { mutableStateOf(false) }
    Box(modifier) {
        OutlinedButton(onClick = { open = true }, modifier = Modifier.fillMaxWidth()) {
            Text("$selected  ▾")
        }
        DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
            options.forEach { option ->
                DropdownMenuItem(
                    text = { Text(label(option)) },
                    onClick = {
                        open = false
                        onSelect(option)
                    },
                )
            }
        }
    }
}

// ---- Oblikovanje

private val slovene = Locale.forLanguageTag("sl-SI")
private val dateFormat = DateTimeFormatter.ofPattern("d. M. yyyy")

/** API vrne ISO čas, prikažemo samo datum. */
internal fun date(iso: String): String = LocalDate.parse(iso.take(10)).format(dateFormat)

internal fun km(value: Int): String = NumberFormat.getIntegerInstance(slovene).format(value) + " km"

internal fun money(value: Double): String {
    val format = NumberFormat.getNumberInstance(slovene)
    val decimals = if (value % 1.0 == 0.0) 0 else 2
    format.minimumFractionDigits = decimals
    format.maximumFractionDigits = decimals
    return format.format(value) + " €"
}

internal fun number(value: Double) =
    if (value % 1.0 == 0.0) value.toLong().toString() else "%.1f".format(value)

internal fun remaining(value: Double, unit: String) =
    if (value < 0) "${number(abs(value))} $unit čez rok" else "še ${number(value)} $unit"

/** Npr. »čez 520 km ali 34 dni« oziroma »2 h čez rok«. */
internal fun dueText(due: NextDue): String {
    val values = listOfNotNull(
        due.remainingKm?.let { it to "km" },
        due.remainingHours?.let { it to "h" },
        due.remainingDays?.let { it to "dni" },
    )
    val whole = NumberFormat.getNumberInstance(slovene)
    val late = values.filter { it.first < 0 }
    return if (late.isNotEmpty()) {
        late.joinToString(" in ") { "${whole.format(abs(it.first))} ${it.second}" } + " čez rok"
    } else {
        "čez " + values.joinToString(" ali ") { "${whole.format(it.first)} ${it.second}" }
    }
}
