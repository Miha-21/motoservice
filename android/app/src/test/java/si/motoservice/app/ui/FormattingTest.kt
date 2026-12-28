package si.motoservice.app.ui

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class FormattingTest {
    @Test
    fun decimalAcceptsCommaAndSpaces() {
        assertEquals(12.5, " 12,5 ".toDecimalOrNull()!!, 0.0)
        assertEquals(98.0, "98".toDecimalOrNull()!!, 0.0)
    }

    @Test
    fun emptyOrInvalidDecimalIsNull() {
        assertNull("".toDecimalOrNull())
        assertNull("abc".toDecimalOrNull())
    }

    @Test
    fun wholeNumberHasNoDecimals() {
        assertEquals("180", number(180.0))
    }

    @Test
    fun negativeRemainderIsOverdue() {
        assertEquals("2 h čez rok", remaining(-2.0, "h"))
    }

    @Test
    fun positiveRemainderAndZeroAreStillAhead() {
        assertEquals("še 180 km", remaining(180.0, "km"))
        assertEquals("še 0 dni", remaining(0.0, "dni"))
    }
}
