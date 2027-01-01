import type { LucideIcon } from 'lucide-react-native';
import AlarmClock from 'lucide-react-native/icons/alarm-clock';
import BatteryCharging from 'lucide-react-native/icons/battery-charging';
import Bell from 'lucide-react-native/icons/bell';
import BellOff from 'lucide-react-native/icons/bell-off';
import BookOpen from 'lucide-react-native/icons/book-open';
import BookOpenText from 'lucide-react-native/icons/book-open-text';
import Bookmark from 'lucide-react-native/icons/bookmark';
import Calculator from 'lucide-react-native/icons/calculator';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Check from 'lucide-react-native/icons/check';
import CheckCheck from 'lucide-react-native/icons/check-check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Circle from 'lucide-react-native/icons/circle';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleDot from 'lucide-react-native/icons/circle-dot';
import CircleMinus from 'lucide-react-native/icons/circle-minus';
import CircleX from 'lucide-react-native/icons/circle-x';
import Clock from 'lucide-react-native/icons/clock';
import Cloud from 'lucide-react-native/icons/cloud';
import CloudDownload from 'lucide-react-native/icons/cloud-download';
import CloudLightning from 'lucide-react-native/icons/cloud-lightning';
import CloudMoon from 'lucide-react-native/icons/cloud-moon';
import CloudOff from 'lucide-react-native/icons/cloud-off';
import CloudRain from 'lucide-react-native/icons/cloud-rain';
import CloudSnow from 'lucide-react-native/icons/cloud-snow';
import Droplets from 'lucide-react-native/icons/droplets';
import CloudSun from 'lucide-react-native/icons/cloud-sun';
import Compass from 'lucide-react-native/icons/compass';
import Copy from 'lucide-react-native/icons/copy';
import Download from 'lucide-react-native/icons/download';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Layers from 'lucide-react-native/icons/layers';
import Flame from 'lucide-react-native/icons/flame';
import Gem from 'lucide-react-native/icons/gem';
import Gift from 'lucide-react-native/icons/gift';
import Hand from 'lucide-react-native/icons/hand';
import HandHeart from 'lucide-react-native/icons/hand-heart';
import Heart from 'lucide-react-native/icons/heart';
import Info from 'lucide-react-native/icons/info';
import Landmark from 'lucide-react-native/icons/landmark';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Leaf from 'lucide-react-native/icons/leaf';
import List from 'lucide-react-native/icons/list';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import MapPin from 'lucide-react-native/icons/map-pin';
import MessageSquareQuote from 'lucide-react-native/icons/message-square-quote';
import Minus from 'lucide-react-native/icons/minus';
import Moon from 'lucide-react-native/icons/moon';
import MoonStar from 'lucide-react-native/icons/moon-star';
import Music from 'lucide-react-native/icons/music';
import Palette from 'lucide-react-native/icons/palette';
import Pause from 'lucide-react-native/icons/pause';
import PersonStanding from 'lucide-react-native/icons/person-standing';
import Pin from 'lucide-react-native/icons/pin';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import Radio from 'lucide-react-native/icons/radio';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Rocket from 'lucide-react-native/icons/rocket';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Search from 'lucide-react-native/icons/search';
import Send from 'lucide-react-native/icons/send';
import Settings from 'lucide-react-native/icons/settings';
import ChartColumn from 'lucide-react-native/icons/chart-column';
import ImageIcon from 'lucide-react-native/icons/image';
import Save from 'lucide-react-native/icons/save';
import Share2 from 'lucide-react-native/icons/share-2';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Square from 'lucide-react-native/icons/square';
import Star from 'lucide-react-native/icons/star';
import Sun from 'lucide-react-native/icons/sun';
import Sunrise from 'lucide-react-native/icons/sunrise';
import Sunset from 'lucide-react-native/icons/sunset';
import Timer from 'lucide-react-native/icons/timer';
import Trash2 from 'lucide-react-native/icons/trash-2';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Type from 'lucide-react-native/icons/type';
import Undo2 from 'lucide-react-native/icons/undo-2';
import Paintbrush from 'lucide-react-native/icons/paintbrush';
import Users from 'lucide-react-native/icons/users';
import Utensils from 'lucide-react-native/icons/utensils';
import Vibrate from 'lucide-react-native/icons/vibrate';
import VolumeX from 'lucide-react-native/icons/volume-x';
import Volume2 from 'lucide-react-native/icons/volume-2';
import WandSparkles from 'lucide-react-native/icons/wand-sparkles';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import X from 'lucide-react-native/icons/x';
import { memo } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { Kaaba, Mosque, Tesbih } from './FaithIcons';

/** Uygulamadaki bütün simgeler: Lucide (ISC lisansı) ve aynı çizgi dilinde FaithIcons. filled = seçili / vurgulu hâl. */
const ICONS = {
  'add': { icon: Plus },
  'remove': { icon: Minus },
  'checkmark': { icon: Check },
  'checkmark-done-outline': { icon: CheckCheck },
  'checkmark-circle': { icon: CircleCheck },
  'checkmark-circle-outline': { icon: CircleCheck },
  'close': { icon: X },
  'close-circle-outline': { icon: CircleX },
  'remove-circle-outline': { icon: CircleMinus },
  'ellipse-outline': { icon: Circle },
  'radio-button-on': { icon: CircleDot },
  'radio-button-off': { icon: Circle },
  'chevron-forward': { icon: ChevronRight },
  'chevron-back': { icon: ChevronLeft },
  'chevron-down': { icon: ChevronDown },
  'moon-outline': { icon: Moon },
  'moon': { icon: Moon, filled: true },
  'sunny-outline': { icon: Sun },
  'sunny': { icon: Sun, filled: true },
  'sunrise': { icon: Sunrise },
  'sunset': { icon: Sunset },
  'moon-star': { icon: MoonStar },
  'cloud-sun': { icon: CloudSun },
  'partly-sunny-outline': { icon: CloudSun },
  'cloudy-night-outline': { icon: CloudMoon },
  'cloud-outline': { icon: Cloud },
  'rainy-outline': { icon: CloudRain },
  'snow-outline': { icon: CloudSnow },
  'thunderstorm-outline': { icon: CloudLightning },
  'cloud-offline-outline': { icon: CloudOff },
  'cloud-download-outline': { icon: CloudDownload },
  'download-outline': { icon: Download },
  'stats-chart-outline': { icon: ChartColumn },
  'image-outline': { icon: ImageIcon },
  'save-outline': { icon: Save },
  'shield-outline': { icon: ShieldCheck },
  'book-outline': { icon: BookOpen },
  'book-text': { icon: BookOpenText },
  'calendar-outline': { icon: CalendarDays },
  water: { icon: Droplets },
  'flame-outline': { icon: Flame },
  'eye-outline': { icon: Eye },
  'eye-off-outline': { icon: EyeOff },
  'layers-outline': { icon: Layers },
  'gift-outline': { icon: Gift },
  'hand-left-outline': { icon: Hand },
  'hand-right-outline': { icon: Hand },
  'notifications-outline': { icon: Bell },
  'notifications-off-outline': { icon: BellOff },
  'settings-outline': { icon: Settings },
  'stop': { icon: Square, filled: true },
  'radio-outline': { icon: Radio },
  'time-outline': { icon: Clock },
  'timer': { icon: Timer },
  'timer-outline': { icon: Timer },
  'alarm-outline': { icon: AlarmClock },
  'volume-high-outline': { icon: Volume2 },
  'volume-mute-outline': { icon: VolumeX },
  'person': { icon: PersonStanding },
  'mosque': { icon: Mosque },
  'tesbih': { icon: Tesbih },
  'kaaba': { icon: Kaaba },
  'undo': { icon: Undo2 },
  'customize': { icon: Paintbrush },
  'compass-outline': { icon: Compass },
  'heart-outline': { icon: Heart },
  'heart': { icon: Heart, filled: true },
  'leaf-outline': { icon: Leaf },
  'people-outline': { icon: Users },
  'people': { icon: Users },
  'battery-charging-outline': { icon: BatteryCharging },
  'calculator-outline': { icon: Calculator },
  'chatbubble-ellipses-outline': { icon: MessageSquareQuote },
  'color-palette-outline': { icon: Palette },
  'copy-outline': { icon: Copy },
  'grid-outline': { icon: LayoutGrid },
  'locate-outline': { icon: LocateFixed },
  'location-outline': { icon: MapPin },
  'options-outline': { icon: SlidersHorizontal },
  'paper-plane-outline': { icon: Send },
  'phone-portrait-outline': { icon: Vibrate },
  'lock-screen': { icon: Smartphone },
  'pin-outline': { icon: Pin },
  'play': { icon: Play, filled: true },
  'pause': { icon: Pause, filled: true },
  'play-back': { icon: ChevronLeft },
  'play-forward': { icon: ChevronRight },
  'refresh': { icon: RefreshCw },
  'refresh-circle-outline': { icon: RefreshCw },
  'reset': { icon: RotateCcw },
  'rocket-outline': { icon: Rocket },
  'sparkles-outline': { icon: Sparkles },
  'sync-outline': { icon: RefreshCw },
  'trash-outline': { icon: Trash2 },
  'share-social-outline': { icon: Share2 },
  'restaurant-outline': { icon: Utensils },
  'information-circle-outline': { icon: Info },
  'ellipsis-horizontal': { icon: Ellipsis },
  'color-wand-outline': { icon: WandSparkles },
  'search': { icon: Search },
  'star': { icon: Star, filled: true },
  'star-outline': { icon: Star },
  'bookmark': { icon: Bookmark, filled: true },
  'bookmark-outline': { icon: Bookmark },
  'text': { icon: Type },
  'list': { icon: List },
  'warning': { icon: TriangleAlert },
  'offline': { icon: WifiOff },
  'music': { icon: Music },
  'tespih': { icon: Gem },
  'landmark': { icon: Landmark },
  'pray': { icon: HandHeart },
} satisfies Record<string, { icon: LucideIcon; filled?: boolean }>;

export type IconName = keyof typeof ICONS;

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Yalnızca açık çizgilerden oluşan simgeler: içleri doldurulursa bozulur. */
const LINE_ONLY = new Set<IconName>([
  'add', 'remove', 'checkmark', 'checkmark-done-outline', 'close', 'chevron-forward', 'chevron-back', 'chevron-down', 'play-back', 'play-forward',
  'refresh', 'refresh-circle-outline', 'sync-outline', 'reset', 'undo', 'radio-outline', 'stats-chart-outline', 'options-outline', 'text', 'list', 'offline',
  'restaurant-outline', 'share-social-outline', 'person', 'color-wand-outline', 'download-outline', 'cloud-download-outline', 'ellipsis-horizontal', 'cloud-offline-outline',
  'notifications-off-outline', 'eye-off-outline', 'search', 'phone-portrait-outline', 'locate-outline', 'hand-left-outline', 'hand-right-outline', 'pray', 'music',
  'checkmark-circle-outline', 'checkmark-circle', 'close-circle-outline', 'remove-circle-outline', 'ellipse-outline', 'radio-button-on', 'radio-button-off', 'sunrise', 'sunset',
]);

/** Seçilen simge stiline göre çizer (Ayarlar → Görünümü özelleştir): çizgi, iki ton ya da dolu. */
export const Icon = memo(function Icon({ name, size = 20, color, strokeWidth = 1.9 }: Props) {
  const theme = useTheme();
  const entry: { icon: LucideIcon; filled?: boolean } = ICONS[name];
  const Glyph = entry.icon;
  const ink = color ?? theme.text;
  const soft = !entry.filled && theme.iconStyle !== 'cizgi' && !LINE_ONLY.has(name);
  return <Glyph size={size} color={ink} strokeWidth={strokeWidth} fill={entry.filled || soft ? ink : 'none'} fillOpacity={soft ? (theme.iconStyle === 'dolu' ? 0.55 : 0.2) : 1} />;
});
