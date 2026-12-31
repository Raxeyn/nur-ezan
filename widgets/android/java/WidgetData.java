package __PACKAGE__.widget;

import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import org.json.JSONObject;
import java.io.File;

/** Uygulamanın AsyncStorage'a yazdığı JSON verisini okur. */
final class WidgetData {
  private WidgetData() {}

  static JSONObject read(Context context) {
    return read(context, "nur.widget");
  }

  static JSONObject read(Context context, String key) {
    File db = context.getDatabasePath("RKStorage");
    if (!db.exists()) return null;
    SQLiteDatabase sqlite = null;
    Cursor c = null;
    try {
      sqlite = SQLiteDatabase.openDatabase(db.getPath(), null, SQLiteDatabase.OPEN_READONLY);
      c = sqlite.rawQuery("SELECT value FROM catalystLocalStorage WHERE key = ?", new String[] {key});
      if (c.moveToFirst()) return new JSONObject(c.getString(0));
    } catch (Exception ignored) {
    } finally {
      if (c != null) c.close();
      if (sqlite != null) sqlite.close();
    }
    return null;
  }
}
