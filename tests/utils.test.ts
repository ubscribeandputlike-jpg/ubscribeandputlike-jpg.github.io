import { describe, expect, it } from 'vitest';
import { hostnameOf, normalizeUrl, pluralize } from '../src/lib/utils';

describe('normalizeUrl', () => {
  it('добавляет https://, если схема не указана', () => {
    expect(normalizeUrl('example.com')).toBe('https://example.com/');
    expect(normalizeUrl('  ozon.ru/product/123  ')).toBe('https://ozon.ru/product/123');
  });

  it('сохраняет http и https', () => {
    expect(normalizeUrl('http://example.com/a?b=1#c')).toBe('http://example.com/a?b=1#c');
    expect(normalizeUrl('https://example.com')).toBe('https://example.com/');
  });

  it('пустая строка остаётся пустой', () => {
    expect(normalizeUrl('')).toBe('');
    expect(normalizeUrl('   ')).toBe('');
  });

  it('отклоняет схемы, кроме http и https', () => {
    expect(() => normalizeUrl('ftp://example.com')).toThrow(/http/i);
    expect(() => normalizeUrl('javascript:alert(1)')).toThrow(/http/i);
    expect(() => normalizeUrl('mailto:me@example.com')).toThrow(/http/i);
    expect(() => normalizeUrl('data:text/html,hi')).toThrow();
  });

  it('отклоняет адреса без домена', () => {
    expect(() => normalizeUrl('localhost')).toThrow();
    expect(() => normalizeUrl('https://localhost:3000/path')).toThrow();
    expect(() => normalizeUrl('localhost:3000')).toThrow();
    expect(() => normalizeUrl('просто текст')).toThrow();
  });

  it('принимает поддомены и порт', () => {
    expect(normalizeUrl('sub.example.co.uk/path')).toBe('https://sub.example.co.uk/path');
    expect(normalizeUrl('example.com:8080/x')).toBe('https://example.com:8080/x');
  });
});

describe('hostnameOf', () => {
  it('убирает www и путь', () => {
    expect(hostnameOf('https://www.ozon.ru/product/1?x=1')).toBe('ozon.ru');
    expect(hostnameOf('http://example.com')).toBe('example.com');
  });

  it('возвращает исходную строку, если это не URL', () => {
    expect(hostnameOf('не url')).toBe('не url');
  });
});

describe('pluralize', () => {
  const forms: [string, string, string] = ['желание', 'желания', 'желаний'];

  it('выбирает форму для 1, 2–4 и 5+', () => {
    expect(pluralize(1, forms)).toBe('желание');
    expect(pluralize(2, forms)).toBe('желания');
    expect(pluralize(3, forms)).toBe('желания');
    expect(pluralize(4, forms)).toBe('желания');
    expect(pluralize(5, forms)).toBe('желаний');
    expect(pluralize(10, forms)).toBe('желаний');
  });

  it('учитывает 11–14 и числа, оканчивающиеся на 1', () => {
    expect(pluralize(11, forms)).toBe('желаний');
    expect(pluralize(12, forms)).toBe('желаний');
    expect(pluralize(14, forms)).toBe('желаний');
    expect(pluralize(21, forms)).toBe('желание');
    expect(pluralize(22, forms)).toBe('желания');
    expect(pluralize(111, forms)).toBe('желаний');
    expect(pluralize(112, forms)).toBe('желаний');
  });

  it('обрабатывает ноль и отрицательные числа', () => {
    expect(pluralize(0, forms)).toBe('желаний');
    expect(pluralize(-1, forms)).toBe('желание');
    expect(pluralize(-5, forms)).toBe('желаний');
  });
});
