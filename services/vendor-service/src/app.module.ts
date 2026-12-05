import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin/admin.controller';
import { HealthController } from './health/health.controller';
import { MessagingModule } from './messaging/messaging.module';
import { VendorsModule } from './vendors/vendors.module';
import { Vendor } from './vendors/entities/vendor.entity';
import { Package } from './vendors/entities/package.entity';
import { Availability } from './vendors/entities/availability.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env.local', '.env'] }),
    TypeOrmModule.forRootAsync({ inject: [ConfigService], useFactory: (config: ConfigService) => ({ type: 'postgres', host: config.get('DB_HOST', 'localhost'), port: Number(config.get('DB_PORT', 5432)), username: config.get('DB_USER', 'postgres'), password: config.get('DB_PASSWORD', 'postgres'), database: config.get('DB_NAME', 'vendor_db'), entities: [Vendor, Package, Availability], synchronize: true }) }),
    MessagingModule,
    VendorsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
