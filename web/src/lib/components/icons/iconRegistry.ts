// One file per icon (rather than the library's barrel import) keeps the dev server fast.
import ArrowDown from '@lucide/svelte/icons/arrow-down';
import ArrowLeft from '@lucide/svelte/icons/arrow-left';
import ArrowRight from '@lucide/svelte/icons/arrow-right';
import ArrowUp from '@lucide/svelte/icons/arrow-up';
import Award from '@lucide/svelte/icons/award';
import Bus from '@lucide/svelte/icons/bus';
import CalendarDays from '@lucide/svelte/icons/calendar-days';
import Camera from '@lucide/svelte/icons/camera';
import Car from '@lucide/svelte/icons/car';
import CarTaxiFront from '@lucide/svelte/icons/car-taxi-front';
import Check from '@lucide/svelte/icons/check';
import ChevronDown from '@lucide/svelte/icons/chevron-down';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import CircleQuestionMark from '@lucide/svelte/icons/circle-question-mark';
import Copy from '@lucide/svelte/icons/copy';
import Crown from '@lucide/svelte/icons/crown';
import Dices from '@lucide/svelte/icons/dices';
import DoorOpen from '@lucide/svelte/icons/door-open';
import Eye from '@lucide/svelte/icons/eye';
import EyeOff from '@lucide/svelte/icons/eye-off';
import Gift from '@lucide/svelte/icons/gift';
import Heart from '@lucide/svelte/icons/heart';
import House from '@lucide/svelte/icons/house';
import Images from '@lucide/svelte/icons/images';
import Link from '@lucide/svelte/icons/link';
import ListMusic from '@lucide/svelte/icons/list-music';
import Lock from '@lucide/svelte/icons/lock';
import LockOpen from '@lucide/svelte/icons/lock-open';
import MapFolded from '@lucide/svelte/icons/map';
import MapPin from '@lucide/svelte/icons/map-pin';
import Maximize from '@lucide/svelte/icons/maximize';
import Megaphone from '@lucide/svelte/icons/megaphone';
import Menu from '@lucide/svelte/icons/menu';
import MessageCircle from '@lucide/svelte/icons/message-circle';
import Moon from '@lucide/svelte/icons/moon';
import Pencil from '@lucide/svelte/icons/pencil';
import Pin from '@lucide/svelte/icons/pin';
import Plus from '@lucide/svelte/icons/plus';
import Pointer from '@lucide/svelte/icons/pointer';
import Receipt from '@lucide/svelte/icons/receipt';
import ShieldCheck from '@lucide/svelte/icons/shield-check';
import Shirt from '@lucide/svelte/icons/shirt';
import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
import Sparkles from '@lucide/svelte/icons/sparkles';
import Swords from '@lucide/svelte/icons/swords';
import Trash from '@lucide/svelte/icons/trash';
import Trophy from '@lucide/svelte/icons/trophy';
import Tv from '@lucide/svelte/icons/tv';
import Undo2 from '@lucide/svelte/icons/undo-2';
import UserRoundCog from '@lucide/svelte/icons/user-round-cog';
import Users from '@lucide/svelte/icons/users';
import UtensilsCrossed from '@lucide/svelte/icons/utensils-crossed';
import Wine from '@lucide/svelte/icons/wine';
import X from '@lucide/svelte/icons/x';

/**
 * Every icon the app draws, by name. One library (Lucide) so every icon shares the same stroke.
 * Feature code refers to icons by these names, so it never imports the icon library itself.
 */
export const icons = {
	'arrow-down': ArrowDown,
	'arrow-left': ArrowLeft,
	'arrow-right': ArrowRight,
	'arrow-up': ArrowUp,
	award: Award,
	bus: Bus,
	calendar: CalendarDays,
	camera: Camera,
	car: Car,
	taxi: CarTaxiFront,
	check: Check,
	'chevron-down': ChevronDown,
	'chevron-right': ChevronRight,
	help: CircleQuestionMark,
	copy: Copy,
	crown: Crown,
	dices: Dices,
	door: DoorOpen,
	eye: Eye,
	'eye-off': EyeOff,
	gift: Gift,
	heart: Heart,
	house: House,
	images: Images,
	link: Link,
	lock: Lock,
	'lock-open': LockOpen,
	map: MapFolded,
	music: ListMusic,
	'map-pin': MapPin,
	fullscreen: Maximize,
	megaphone: Megaphone,
	message: MessageCircle,
	moon: Moon,
	more: Menu,
	pencil: Pencil,
	pin: Pin,
	plus: Plus,
	pointer: Pointer,
	receipt: Receipt,
	trash: Trash,
	shirt: Shirt,
	'shield-check': ShieldCheck,
	'shopping-bag': ShoppingBag,
	tune: SlidersHorizontal,
	sparkles: Sparkles,
	swords: Swords,
	trophy: Trophy,
	tv: Tv,
	undo: Undo2,
	'switch-user': UserRoundCog,
	users: Users,
	utensils: UtensilsCrossed,
	wine: Wine,
	close: X
};

export type IconName = keyof typeof icons;
