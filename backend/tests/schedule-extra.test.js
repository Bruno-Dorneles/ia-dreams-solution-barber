const assert = require('node:assert/strict');
const { BarberShopService } = require('../src/services/barbershop.service');

const service = new BarberShopService();
const stamp = Date.now();
const registration = service.registerOwner({
  name: 'Teste Horario Extra',
  barbershopName: `Barbearia Extra ${stamp}`,
  email: `extra-${stamp}@example.com`,
  contact: '51999999999',
  password: 'Teste@123',
  confirmPassword: 'Teste@123',
});

assert.ok(!registration.error, registration.error);
const barbershop = service.getBarberShop(registration.barbershopId);
const sundayClosed = Object.fromEntries(
  Object.entries(barbershop.scheduleWeeklyHours).map(([day, config]) => [
    day,
    day === 'sunday' ? { ...config, enabled: false } : config,
  ]),
);

service.updateBarberShop({
  barbershopId: barbershop.id,
  scheduleWeeklyHours: sundayClosed,
  scheduleExtraIntervals: [
    {
      id: 'extra-single',
      scope: 'single',
      startDate: '2026-12-06',
      endDate: '2026-12-02',
      startTime: '20:00',
      endTime: '00:00',
      note: 'Domingo especial',
    },
    {
      id: 'extra-range',
      scope: 'range',
      startDate: '2026-12-07',
      endDate: '2026-12-09',
      startTime: '19:00',
      endTime: '21:00',
      note: 'Semana especial',
    },
  ],
  scheduleBlockedIntervals: [
    {
      id: 'blocked-inside-extra',
      scope: 'single',
      startDate: '2026-12-06',
      endDate: '2026-12-06',
      startTime: '21:00',
      endTime: '22:00',
      note: 'Pausa',
    },
  ],
});

const page = service.getPublicBookingPage(barbershop.publicSlug);
assert.equal(page.barbershop.scheduleExtraIntervals.length, 2);
assert.equal(page.barbershop.scheduleExtraIntervals[0].startDate, '2026-12-06');
assert.equal(page.barbershop.scheduleExtraIntervals[0].endDate, '2026-12-06');
const professionalId = page.professionals[0].id;
const serviceId = page.services[0].id;

function book(startsAt, suffix) {
  return service.createPublicSchedule(barbershop.publicSlug, {
    professionalId,
    serviceId,
    clientName: `Cliente ${suffix}`,
    clientContact: `51999999${String(suffix).padStart(3, '0')}`,
    startsAt,
  });
}

assert.ok(!book('2026-12-06T20:00', 1).error, 'Horário extra em dia fechado deveria abrir');
assert.match(book('2026-12-06T21:00', 2).error || '', /ocupado/i, 'Intervalo reservado deve vencer o horário extra');
assert.match(book('2026-12-06T19:00', 3).error || '', /nao esta disponivel/i, 'Fora do horário extra deve permanecer fechado');
assert.match(book('2026-12-13T20:00', 4).error || '', /nao esta disponivel/i, 'Outro domingo deve permanecer fechado');
assert.ok(!book('2026-12-07T19:00', 5).error, 'Primeiro dia do período extra deveria abrir');
assert.ok(!book('2026-12-08T19:00', 6).error, 'Dia intermediário do período extra deveria abrir');
assert.ok(!book('2026-12-09T19:00', 7).error, 'Último dia do período extra deveria abrir');
assert.match(book('2026-12-10T19:00', 8).error || '', /nao esta disponivel/i);

console.log('Horários extras: 8 cenários validados com sucesso.');
