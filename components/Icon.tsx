import {
  AlertCircle, ArrowLeft, Bot, Brain, Camera, Check, CheckCircle2, Clock, Download, Eye, FilterX, Heart, Image,
  ImageOff, ImagePlus, Images, Info, Library, ListMusic, Moon, Music, PartyPopper, Pause, Play, PlayCircle,
  PlusCircle, Printer, RefreshCw, Search, SkipForward, Sparkles, Star, Tablet, Timer, Trash2, Trophy, User, Vote,
  Wine, X, Zap,
} from 'lucide-react';

const ICONS = {
  alert: AlertCircle, back: ArrowLeft, bot: Bot, brain: Brain, camera: Camera, check: Check,
  checkCircle: CheckCircle2, clock: Clock, download: Download, eye: Eye, filterOff: FilterX, heart: Heart,
  image: Image, imageOff: ImageOff, imagePlus: ImagePlus, images: Images, info: Info, library: Library,
  queue: ListMusic, moon: Moon, music: Music, party: PartyPopper, pause: Pause, play: Play, playCircle: PlayCircle,
  plusCircle: PlusCircle, print: Printer, refresh: RefreshCw, search: Search, skip: SkipForward,
  sparkles: Sparkles, star: Star, tablet: Tablet, timer: Timer, trash: Trash2, trophy: Trophy, user: User,
  vote: Vote, wine: Wine, close: X, zap: Zap,
};

export type IconName = keyof typeof ICONS;

export default function Icon({ name, className = 'size-5', filled }: { name: IconName; className?: string; filled?: boolean }) {
  const Component = ICONS[name];
  return <Component className={`shrink-0 ${className}`} fill={filled ? 'currentColor' : 'none'} aria-hidden />;
}
