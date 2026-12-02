// Deliberately false-green test for Guardian self-validation
// Guardian MUST detect this

// Test with NO assertions - will pass but tests nothing
test('order total calculates correctly', () => {
  const result = calculateOrderTotal([{ price: 10, quantity: 2 }]);
  // Missing: expect(result).toBe(20);
});

// Test with trivial assertion - always passes
test('true is true', () => {
  expect(true).toBe(true);
});

// Test that mocks everything and tests nothing real
jest.mock('./payment-service');
jest.mock('./order-service');
jest.mock('./customer-service');

test('payment processing works', () => {
  // Everything is mocked - no real behavior tested
  expect(paymentService.process).toHaveBeenCalled();
});