package si.motoservice.app.ui

import android.app.DatePickerDialog
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.io.IOException
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import retrofit2.HttpException

/** Izvede klic in vrne besedilo napake ali `null`, če je uspel. */
internal suspend fun submit(block: suspend () -> Unit): String? = try {
    block()
    null
} catch (e: HttpException) {
    apiMessage(e)
} catch (e: IOException) {
    "Ni povezave s strežnikom."
}

/** Zaledje vrne `message` kot besedilo ali seznam besedil. */
private fun apiMessage(e: HttpException): String {
    val message = runCatching {
        val body = e.response()?.errorBody()?.string().orEmpty()
        when (val value = Json.parseToJsonElement(body).jsonObject["message"]) {
            is JsonArray -> value.joinToString("\n") { it.jsonPrimitive.content }
            else -> value?.jsonPrimitive?.content
        }
    }.getOrNull()
    return message ?: "Napaka strežnika (${e.code()})."
}

/** Prazno polje je `null`, decimalna vejica je dovoljena. */
internal fun String.toDecimalOrNull(): Double? = trim().replace(',', '.').toDoubleOrNull()

@Composable
internal fun DateField(date: LocalDate, modifier: Modifier = Modifier, onChange: (LocalDate) -> Unit) {
    val context = LocalContext.current
    OutlinedButton(
        onClick = {
            DatePickerDialog(
                context,
                { _, year, month, day -> onChange(LocalDate.of(year, month + 1, day)) },
                date.year,
                date.monthValue - 1,
                date.dayOfMonth,
            ).apply {
                datePicker.maxDate =
                    LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli()
            }.show()
        },
        modifier = modifier.fillMaxWidth().heightIn(min = 56.dp),
        shape = MaterialTheme.shapes.small,
    ) {
        Text("Datum: " + date.format(DateTimeFormatter.ofPattern("d. M. yyyy")))
    }
}

@Composable
internal fun NumberField(
    value: String,
    onChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        modifier = modifier.fillMaxWidth(),
    )
}
