package si.motoservice.app.ui

import android.content.ClipData
import android.content.Context
import android.content.Intent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import java.io.File
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import si.motoservice.app.R
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.NextDue
import si.motoservice.app.data.Service
import si.motoservice.app.ui.theme.*

private data class Details(val motorcycle: Motorcycle, val schedule: List<NextDue>, val services: List<Service>)

@Composable
internal fun MotorcycleDetailScreen(
    api: MotoApi,
    motorcycle: Motorcycle,
    isOwner: Boolean,
    onBack: () -> Unit,
    onEdit: (Motorcycle) -> Unit,
    onAddReading: (Motorcycle) -> Unit,
    onAddService: () -> Unit,
) {
    val load = rememberLoad(motorcycle.id) {
        coroutineScope {
            val current = async { api.motorcycle(motorcycle.id) }
            val schedule = async { api.schedule(motorcycle.id) }
            val services = async { api.services(motorcycle.id) }
            Details(current.await(), schedule.await(), services.await())
        }
    }
    val details = load.data
    // Po vpisu je stanje na strežniku novejše od tistega s seznama.
    val current = details?.motorcycle ?: motorcycle

    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var exporting by remember { mutableStateOf(false) }
    var exportError by remember { mutableStateOf<String?>(null) }

    fun export() {
        exporting = true
        scope.launch {
            exportError = submit { sharePdf(context, api, motorcycle.id) }
            exporting = false
        }
    }

    Scaffold(
        topBar = {
            TopBar("${current.make} ${current.model}", onBack) {
                if (isOwner) IconAction(R.drawable.ic_edit, "Uredi motocikel") { onEdit(current) }
            }
        },
        bottomBar = {
            Surface(color = Color.White, shadowElevation = 4.dp) {
                Row(
                    Modifier.navigationBarsPadding().padding(16.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    if (isOwner) {
                        OutlinedButton(
                            onClick = ::export,
                            enabled = !exporting,
                            modifier = Modifier.weight(1f).height(52.dp),
                            shape = MaterialTheme.shapes.medium,
                        ) {
                            Icon(painterResource(R.drawable.ic_download), contentDescription = null)
                            Text(if (exporting) "  Pripravljam…" else "  Izvozi PDF", color = Ink)
                        }
                    }
                    Button(
                        onClick = onAddService,
                        modifier = Modifier.weight(1f).height(52.dp),
                        shape = MaterialTheme.shapes.medium,
                    ) {
                        Text("+  Nov servis")
                    }
                }
            }
        },
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                WhiteCard {
                    Row {
                        Fact("Letnik", current.year.toString(), Modifier.weight(1f))
                        Fact("Registracija", current.plate?.ifBlank { null } ?: "–", Modifier.weight(1.2f))
                        val meter = current.currentHours?.let { "${number(it)} h" } ?: km(current.currentKm)
                        Fact("Števec", meter, Modifier.weight(1.2f))
                    }
                    if (isOwner) {
                        TextButton(onClick = { onAddReading(current) }, modifier = Modifier.align(Alignment.End)) {
                            Text("Vpiši stanje števca")
                        }
                    }
                }
            }
            exportError?.let { item { Text(it, color = MaterialTheme.colorScheme.error) } }
            if (details == null) {
                item { LoadState(load) }
            } else {
                item { SectionTitle("Prihajajoči posegi") }
                item {
                    WhiteCard {
                        details.schedule.forEachIndexed { index, due ->
                            if (index > 0) HorizontalDivider(color = Line)
                            Row(Modifier.padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f).padding(end = 8.dp)) {
                                    Text(due.name, fontWeight = FontWeight.SemiBold)
                                    Text(dueText(due), color = Muted, style = MaterialTheme.typography.bodyMedium)
                                }
                                StatusTag(due.status)
                            }
                        }
                    }
                }
                item { SectionTitle("Servisna zgodovina") }
                if (details.services.isEmpty()) {
                    item { Text("Ni še nobenega servisa.", color = Muted) }
                }
                itemsIndexed(details.services, key = { _, it -> it.id }) { index, service ->
                    ServiceEntry(service, latest = index == 0)
                }
            }
        }
    }
}

@Composable
private fun Fact(label: String, value: String, modifier: Modifier) {
    Column(modifier) {
        Text(label, color = Muted, style = MaterialTheme.typography.bodySmall)
        Text(value, fontWeight = FontWeight.Bold)
    }
}

/** Prenese PDF v predpomnilnik in ga ponudi drugim aplikacijam. */
private suspend fun sharePdf(context: Context, api: MotoApi, motorcycleId: String) {
    val body = api.exportPdf(motorcycleId)
    val file = withContext(Dispatchers.IO) {
        val folder = File(context.cacheDir, "exports").apply { mkdirs() }
        File(folder, "servisna-knjizica.pdf").also { target ->
            body.byteStream().use { input -> target.outputStream().use { input.copyTo(it) } }
        }
    }
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
    val send = Intent(Intent.ACTION_SEND).apply {
        type = "application/pdf"
        putExtra(Intent.EXTRA_STREAM, uri)
        clipData = ClipData.newRawUri("", uri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    context.startActivity(Intent.createChooser(send, "Izvozi PDF"))
}
