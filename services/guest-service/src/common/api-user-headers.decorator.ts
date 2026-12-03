import { applyDecorators } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { Role } from './auth';

/** Shows the two auth headers in Swagger. Documentation only: @Roles does the enforcing. */
export const ApiUserHeaders = () =>
  applyDecorators(
    ApiHeader({ name: 'x-user-id', description: 'User ID or calling service name', required: true }),
    ApiHeader({ name: 'x-user-role', enum: Object.values(Role), required: true }),
  );
