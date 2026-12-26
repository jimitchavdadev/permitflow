import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PermitStatus, PermitType } from '@prisma/client';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard, Roles, RolesGuard } from './auth.module';
import { PermitService } from './permit.service';

const ALLOWED_DOC_MIMES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'text/plain']);

class ApplyPermitDto {
  @IsEnum(PermitType) permitType: PermitType;
  @IsString() @IsNotEmpty() applicantName: string;
  @IsEmail() applicantEmail: string;
  @IsString() @IsNotEmpty() siteAddress: string;
  @IsString() @IsNotEmpty() description: string;
}

class ScheduleInspectionDto {
  @IsString() @IsNotEmpty() inspectorName: string;
  @IsString() @IsNotEmpty() scheduledFor: string;
}

class TransitionDto {
  @IsEnum(PermitStatus) status: PermitStatus;
  @IsOptional() @IsString() rationale?: string;
}

@Controller('permits')
export class PermitController {
  constructor(private readonly service: PermitService) {}

  @Get()
  list() {
    return this.service.listPermits();
  }

  @Post()
  apply(@Body() dto: ApplyPermitDto) {
    return this.service.apply(dto);
  }

  @Post(':id/documents')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_DOC_MIMES.has(file.mimetype)) {
          cb(new BadRequestException('Only PDF, PNG, JPEG, or TXT files are allowed'), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  uploadDoc(
    @Param('id') id: string,
    @Body('docType') docType: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Document file is required');
    }
    return this.service.uploadDocument(id, docType || 'SITE_PLAN', file.originalname, file.buffer, file.mimetype);
  }

  @Post(':id/pay')
  payFee(@Param('id') id: string) {
    return this.service.payFee(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('REVIEWER', 'INSPECTOR')
  @Post(':id/inspections')
  scheduleInspection(
    @Param('id') id: string,
    @Body() dto: ScheduleInspectionDto,
    @Req() req: { user: { email: string } },
  ) {
    return this.service.scheduleInspection(id, dto.inspectorName, dto.scheduledFor, req.user.email);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('REVIEWER', 'INSPECTOR')
  @Patch(':id/status')
  transition(
    @Param('id') id: string,
    @Body() dto: TransitionDto,
    @Req() req: { user: { email: string } },
  ) {
    return this.service.transitionStatus(id, dto.status, req.user.email, dto.rationale ?? '');
  }
}
