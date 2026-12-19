import { BookingStatus } from '@/types/bookings';

const STATUS_STYLES: Record<BookingStatus, string> = {
  PENDING: 'bg-[#E99A35]/15 text-[#B57018] border-[#E99A35]/35',
  ACCEPTED: 'bg-[#EAF2EF] text-[#263431] border-[#A3B197]/60',
  ARRIVED: 'bg-[#D0DDD4]/70 text-[#2A2720] border-[#A3B197]',
  IN_PROGRESS: 'bg-[#101817] text-[#D5E24A] border-[#101817]',
  COMPLETED: 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30',
  CANCELLED: 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30',
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-bold uppercase ${STATUS_STYLES[status]}`}
    >
      {status === 'IN_PROGRESS' && (
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D5E24A] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D5E24A]" />
        </span>
      )}
      {status.replace('_', ' ')}
    </span>
  );
}
