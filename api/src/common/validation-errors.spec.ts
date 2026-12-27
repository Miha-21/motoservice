import { validationException } from './validation-errors';

it('za vsako polje izpiše eno, najosnovnejše sporočilo', () => {
  const error = validationException([
    {
      property: 'password',
      constraints: { isByteLength: 'Predolgo.', isString: 'Obvezno.' },
    },
    {
      property: 'items',
      children: [
        {
          property: '1',
          children: [{ property: 'price', constraints: { min: 'Negativno.' } }],
        },
      ],
    },
  ]);
  expect(error.getResponse()).toMatchObject({
    message: ['Obvezno.', '2. postavka: Negativno.'],
  });
});
