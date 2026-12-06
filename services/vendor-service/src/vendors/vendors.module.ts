import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from '../admin/admin.controller';
import { MessagingModule } from '../messaging/messaging.module';
import { BookingEventsListener } from '../messaging/booking-events.listener';
import { Availability } from './entities/availability.entity';
import { Package } from './entities/package.entity';
import { Vendor } from './entities/vendor.entity';
import { VendorsController } from './vendors.controller';
import { VendorsService } from './vendors.service';
@Module({ imports: [MessagingModule, TypeOrmModule.forFeature([Vendor, Package, Availability])], controllers: [VendorsController, AdminController], providers: [VendorsService, BookingEventsListener], exports: [VendorsService] })
export class VendorsModule {}
