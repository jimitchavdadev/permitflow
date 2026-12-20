import { Controller, Get, Module } from '@nestjs/common';
import { AuthModule } from './auth.module';
import { MinioService } from './minio.service';
import { PermitController } from './permit.controller';
import { PermitService } from './permit.service';
import { PrismaModule } from './prisma.module';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'permitflow-api', timestamp: new Date().toISOString() };
  }
}

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [HealthController, PermitController],
  providers: [MinioService, PermitService],
})
export class AppModule {}
