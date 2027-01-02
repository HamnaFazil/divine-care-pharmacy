export const pharmacy = {
  name: 'Divine Care Pharmacy',
  nameTamil: 'டிவைன் கேர் பார்மசி',
  phoneDisplay: '077 325 4201',
  phoneHref: 'tel:+94773254201',
  address: ['St. Theresa Street, Ward No. 8', 'Pesalai, Mannar, Sri Lanka'],
  hours: {
    monSat: '8:00 am – 9:00 pm',
    sunday: '8:00 am – 12:00 pm',
  },
  doctorName: 'Dr. B. Thurshika (MBBS)',
  doctorHours: '4:00 pm – 8:00 pm',
  // Pending pharmacy confirmation: the English flyer says 8:00 pm,
  // the Tamil poster says 9:00 pm.
  doctorHoursConfirmed: false,
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Divine+Care+Pharmacy+Pesalai',
} as const
