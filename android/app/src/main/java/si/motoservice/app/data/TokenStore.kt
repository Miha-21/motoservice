package si.motoservice.app.data

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "tokens")

class TokenStore(private val context: Context) {
    private val access = stringPreferencesKey("access")
    private val refresh = stringPreferencesKey("refresh")
    val isLoggedIn: Flow<Boolean> = context.dataStore.data.map { it[refresh] != null }

    suspend fun accessToken(): String? = context.dataStore.data.first()[access]
    suspend fun refreshToken(): String? = context.dataStore.data.first()[refresh]

    suspend fun save(tokens: Tokens) {
        context.dataStore.edit {
            it[access] = tokens.accessToken
            it[refresh] = tokens.refreshToken
        }
    }

    suspend fun saveAccess(token: String) {
        context.dataStore.edit { it[access] = token }
    }

    suspend fun clear() {
        context.dataStore.edit { it.clear() }
    }
}