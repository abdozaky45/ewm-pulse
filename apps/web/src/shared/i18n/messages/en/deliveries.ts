export const deliveries = {
  'deliveries.description':
    'What still has to come in or go out, and what is late. All of it is about now, so the date range changes nothing here.',

  'deliveries.inbound': 'Inbound',
  'deliveries.outbound': 'Outbound',

  'deliveries.openInbound': 'Open inbound deliveries',
  'deliveries.openOutbound': 'Open outbound deliveries',
  'deliveries.toPutAway': 'To be put away',
  'deliveries.toSend': 'To be sent',
  'deliveries.overdueInbound': 'Overdue inbound deliveries',
  'deliveries.overdueOutbound': 'Overdue outbound deliveries',
  'deliveries.shouldBeHere': 'Should be here already',
  'deliveries.shouldHaveLeft': 'Should have left already',
  'deliveries.nothingLate': 'Nothing is late',
  'deliveries.noneOpen': 'No open deliveries right now.',

  'deliveriesByStatus.title': 'Open deliveries by status',
  'deliveriesByStatus.description': 'Right now, by whether the work on them has begun.',
  'deliveriesByStatus.status': 'Status',
  'deliveriesByStatus.notStarted': 'Not started',
  'deliveriesByStatus.partial': 'Partly done',
  'deliveriesByStatus.unknown': 'Unknown status',

  'deliveriesByDue.title': 'Open deliveries by due date',
  'deliveriesByDue.description':
    'Right now. Inbound ones are due when they should arrive, outbound ones when they should leave.',
  'deliveriesByDue.due': 'Due',
  'deliveriesByDue.overdue': 'Overdue',
  'deliveriesByDue.notDue': 'Not due yet',
  'deliveriesByDue.withoutDate': 'No date',

  'overdueByAge.title': 'Overdue deliveries by age',
  'overdueByAge.description': 'Right now, by the time since they were due.',
  'overdueByAge.empty': 'Nothing is overdue right now.',
  'overdueByAge.overdueFor': 'Overdue for',
} as const;
