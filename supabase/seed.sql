-- =========================================
-- DIVINE CARE PHARMACY
-- INITIAL SERVICE DATA
-- =========================================

insert into public.services (
    slug,
    name,
    description,
    duration_minutes,
    mon_sat_open,
    mon_sat_close,
    sun_open,
    sun_close,
    sort_order,
    is_active
)
values
(
    'doctor-channeling',
    'Doctor Channeling',
    'Consult Dr. B. Thurshika (MBBS)',
    15,
    '16:00',
    '20:00',
    null,
    null,
    1,
    true
),
(
    'blood-testing',
    'Blood Testing',
    'Blood tests',
    10,
    '08:00',
    '21:00',
    '08:00',
    '12:00',
    2,
    true
),
(
    'urine-testing',
    'Urine Testing',
    'Routine urine tests',
    10,
    '08:00',
    '21:00',
    '08:00',
    '12:00',
    3,
    true
),
(
    'blood-pressure',
    'Blood Pressure Checking',
    'Quick blood pressure reading',
    5,
    '08:00',
    '21:00',
    '08:00',
    '12:00',
    4,
    true
),
(
    'blood-sugar',
    'Quick Blood Sugar Testing',
    'Instant blood sugar reading',
    5,
    '08:00',
    '21:00',
    '08:00',
    '12:00',
    5,
    true
);