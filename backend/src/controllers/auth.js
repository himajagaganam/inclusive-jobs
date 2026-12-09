import { clearSession, issueSession } from '../middleware/auth.js';
import { validateLogin, validateRegistration } from '../utils/auth-validation.js';

export function authControllers(service) {
  return {
    async register(request, response) {
      const validation = validateRegistration(request.body);
      if (validation.error) return response.status(400).json({ error: validation.error });
      const user = await service.register(validation.value);
      if (!user) return response.status(409).json({ error: 'An account already uses that email.' });
      issueSession(response, user);
      return response.status(201).json({ user });
    },

    async login(request, response) {
      const validation = validateLogin(request.body);
      if (validation.error) return response.status(400).json({ error: validation.error });
      const { email, password } = validation.value;
      const user = await service.login(email, password);
      if (!user) return response.status(401).json({ error: 'Invalid email or password.' });
      issueSession(response, user);
      return response.json({ user });
    },

    me(request, response) {
      return response.json({ user: request.user });
    },

    logout(_request, response) {
      clearSession(response);
      return response.sendStatus(204);
    },
  };
}
