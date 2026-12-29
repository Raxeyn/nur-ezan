// Taha — iOS WidgetKit şablonu: "Vakte Kalan Süre" + "Günün Ayeti"
// Kurulum adımları için widgets/ios/README.md dosyasına bakın.
import SwiftUI
import WidgetKit

private let appGroup = "group.com.nur.ezan"
private let storageKey = "nur.widget"

struct WidgetMoment: Codable { let key: String; let label: String; let at: Double }
struct WidgetAyet: Codable { let arabic: String; let meaning: String; let ref: String }
struct WidgetPayload: Codable {
  let updatedAt: Double
  let appName: String
  let location: String
  let moments: [WidgetMoment]
  let ayet: WidgetAyet
}

func loadPayload() -> WidgetPayload? {
  guard let raw = UserDefaults(suiteName: appGroup)?.string(forKey: storageKey),
        let data = raw.data(using: .utf8) else { return nil }
  return try? JSONDecoder().decode(WidgetPayload.self, from: data)
}

struct NurEntry: TimelineEntry {
  let date: Date
  let nextLabel: String
  let nextAt: Date?
  let location: String
  let ayet: WidgetAyet?
}

struct NurProvider: TimelineProvider {
  func placeholder(in context: Context) -> NurEntry {
    NurEntry(date: .now, nextLabel: "Akşam", nextAt: .now.addingTimeInterval(3600), location: "İstanbul",
             ayet: WidgetAyet(arabic: "إِنَّ مَعَ الْعُسْرِ يُسْرًا", meaning: "Şüphesiz zorlukla beraber bir kolaylık vardır.", ref: "İnşirâh 94:6"))
  }

  func getSnapshot(in context: Context, completion: @escaping (NurEntry) -> Void) {
    completion(placeholder(in: context))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<NurEntry>) -> Void) {
    let payload = loadPayload()
    let now = Date()
    let upcoming = (payload?.moments ?? []).map { ($0.label, Date(timeIntervalSince1970: $0.at / 1000)) }.filter { $0.1 > now }
    // Her vakit için bir kayıt: sayaç (Text(timerInterval:)) sistem tarafından canlı güncellenir, pil harcamaz.
    var entries: [NurEntry] = [NurEntry(date: now, nextLabel: upcoming.first?.0 ?? "Taha", nextAt: upcoming.first?.1,
                                        location: payload?.location ?? "", ayet: payload?.ayet)]
    for (i, m) in upcoming.enumerated() where i + 1 < upcoming.count {
      entries.append(NurEntry(date: m.1, nextLabel: upcoming[i + 1].0, nextAt: upcoming[i + 1].1, location: payload?.location ?? "", ayet: payload?.ayet))
    }
    completion(Timeline(entries: entries, policy: .after(upcoming.last?.1 ?? now.addingTimeInterval(3600))))
  }
}

private let gold = Color(red: 0.96, green: 0.76, blue: 0.42)
private let bg = LinearGradient(colors: [Color(red: 0.05, green: 0.07, blue: 0.19), Color(red: 0.23, green: 0.19, blue: 0.44)],
                                startPoint: .topLeading, endPoint: .bottomTrailing)

struct CountdownView: View {
  let entry: NurEntry
  var body: some View {
    VStack(spacing: 4) {
      Text("\(entry.nextLabel) vaktine").font(.caption).foregroundStyle(.white.opacity(0.7))
      if let at = entry.nextAt {
        Text(timerInterval: entry.date...at, countsDown: true)
          .font(.system(size: 30, weight: .bold, design: .rounded)).monospacedDigit()
          .multilineTextAlignment(.center).foregroundStyle(.white)
        Text(at, style: .time).font(.caption.bold()).foregroundStyle(gold)
      } else {
        Text("Uygulamayı açın").font(.footnote).foregroundStyle(.white)
      }
      Text(entry.location).font(.caption2).foregroundStyle(.white.opacity(0.5)).lineLimit(1)
    }
    .containerBackground(bg, for: .widget)
  }
}

struct AyetView: View {
  let entry: NurEntry
  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      Text("GÜNÜN AYETİ").font(.caption2.bold()).foregroundStyle(gold)
      Text(entry.ayet?.arabic ?? "").font(.title3).frame(maxWidth: .infinity, alignment: .trailing).foregroundStyle(.white).lineLimit(2)
      Text("“\(entry.ayet?.meaning ?? "")”").font(.footnote.italic()).foregroundStyle(.white.opacity(0.9)).lineLimit(3)
      Text(entry.ayet?.ref ?? "").font(.caption2).foregroundStyle(.white.opacity(0.5))
    }
    .containerBackground(bg, for: .widget)
  }
}

struct NurCountdownWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "NurCountdown", provider: NurProvider()) { CountdownView(entry: $0) }
      .configurationDisplayName("Vakte Kalan Süre")
      .description("Sıradaki namaz vaktine canlı geri sayım.")
      .supportedFamilies([.systemSmall, .accessoryRectangular])
  }
}

struct NurAyetWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "NurAyet", provider: NurProvider()) { AyetView(entry: $0) }
      .configurationDisplayName("Günün Ayeti")
      .description("Her gün yeni bir ayet.")
      .supportedFamilies([.systemMedium])
  }
}

@main
struct NurWidgetBundle: WidgetBundle {
  var body: some Widget {
    NurCountdownWidget()
    NurAyetWidget()
  }
}
