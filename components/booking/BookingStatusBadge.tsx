import { BookingStatus } from '@/types/bookings';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';

const STATUS_VARIANT: Record<BookingStatus, BadgeVariant> = {
  PENDING: 'amber',
  ACCEPTED: 'neutral',
  ARRIVED: 'cyan',
  IN_PROGRESS: 'charcoal',
  COMPLETED: 'emerald',
  CANCELLED: 'rose',
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge
      variant={STATUS_VARIANT[status]}
      dot={status === 'IN_PROGRESS'}
      pulse={status === 'IN_PROGRESS'}
      size="xs"
    >
      {status.replace('_', ' ')}
    </Badge>
  );
}
