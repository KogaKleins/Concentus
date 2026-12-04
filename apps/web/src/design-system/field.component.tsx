import { acceptance } from '../../../../tests/acceptance.mjs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Field, TextInput } from './index';

const field = acceptance.field.titles;

afterEach(cleanup);

test(field.edicao, () => {
  const { rerender } = render(
    <Field label="E-mail" help="Endereço do responsável" error="Formato inválido">
      <TextInput name="email" />
    </Field>,
  );
  const input = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'E-mail',
    description: 'Endereço do responsável Formato inválido',
  });
  expect(input.getAttribute('aria-invalid')).toBe('true');
  fireEvent.change(input, { target: { value: 'teste@example.invalid' } });
  expect(input.value).toBe('teste@example.invalid');
  rerender(
    <Field label="E-mail" help="Endereço do responsável">
      <TextInput name="email" />
    </Field>,
  );
  expect(input.getAttribute('aria-invalid')).toBeNull();
  expect(screen.queryByText('Formato inválido')).toBeNull();
});
