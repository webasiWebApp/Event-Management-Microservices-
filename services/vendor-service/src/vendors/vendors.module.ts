import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from '../admin/admin.controller';
import { MessagingModule } from '../messaging/messaging.module';
import { BookingConsumers } from '../messaging/booking-consumers';
import { Availability } from './entities/availability.entity';
import { Package } from './entities/package.entity';
import { Vendor } from './entities/vendor.entity';
import { VendorsController } from './vendors.controller';
import { VendorsService } from './vendors.service';
@Module({ imports: [MessagingModule, TypeOrmModule.forFeature([Vendor, Package, Availability])], controllers: [VendorsController, AdminController], providers: [VendorsService, BookingConsumers], exports: [VendorsService] })
export class VendorsModule {}
