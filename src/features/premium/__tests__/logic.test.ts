import { aiErrorMessage } from '../logic';

describe('aiErrorMessage', () => {
  it('explains a missing API key without technical detail', () => {
    expect(aiErrorMessage('ai_not_configured')).toMatch(/isn’t set up yet/);
  });
  it('points non-premium users to the free flow', () => {
    expect(aiErrorMessage('not_premium')).toMatch(/Copy AI prompt/);
  });
  it('uses the server message for bad requests and unknown errors', () => {
    expect(aiErrorMessage('bad_request', 'That description is too long.')).toBe('That description is too long.');
    expect(aiErrorMessage('weird', 'Boom')).toBe('Boom');
    expect(aiErrorMessage(null)).toMatch(/Try again/);
  });
});
