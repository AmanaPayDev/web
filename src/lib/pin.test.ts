import { describe, expect, it } from 'vitest';
import { isTrivialPin } from './pin';

describe('isTrivialPin', () => {
  it.each(['000000', '111111', '123456', '654321', '345678', '890123'])('flags %s', (pin) => {
    expect(isTrivialPin(pin)).toBe(true);
  });
  it.each(['482613', '102938', '135790'])('accepts %s', (pin) => {
    expect(isTrivialPin(pin)).toBe(false);
  });
});
