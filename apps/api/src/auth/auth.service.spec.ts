import { usernameFrom } from './auth.service';

describe('usernameFrom (Google)', () => {
  it('бере латиницю з given_name і додає 4 цифри', () => {
    expect(usernameFrom({ given_name: 'Max', email: 'm@x.com' } as never)).toMatch(/^Max_\d{4}$/);
  });

  it('кирилиця → береться з email', () => {
    expect(usernameFrom({ given_name: 'Володимир', email: 'vova.dev@gmail.com' } as never)).toMatch(/^vovadev_\d{4}$/);
  });

  it('нічого придатного → racer_NNNN, завжди валідне ім’я', () => {
    const u = usernameFrom({ given_name: 'Ім’я', email: 'ім’я@пошта.укр' } as never);
    expect(u).toMatch(/^racer_\d{4}$/);
    expect(u).toMatch(/^[a-zA-Z0-9_]{3,20}$/);
  });
});
