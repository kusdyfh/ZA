import { Global, Module } from '@nestjs/common';
import { LoginLockoutService } from './login-lockout.service';
import { SecurityEventLogger } from './security-event-logger';

/** Sign-in lockout and security event logging, shared by the staff and customer auth flows. */
@Global()
@Module({
  providers: [LoginLockoutService, SecurityEventLogger],
  exports: [LoginLockoutService, SecurityEventLogger],
})
export class SecurityModule {}
