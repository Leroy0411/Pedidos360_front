import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface KafkaTopic {
  name: string;
  internal: boolean;
  partitions: number;
  replicationFactor: number;
  retentionMs: string;
  cleanupPolicy: string;
  minInsyncReplicas: string;
}

export interface ConsumerGroup {
  groupId: string;
  state: string;
  members: number;
  topics: string[];
  lag: number;
}

export interface CreateTopicRequest {
  name: string;
  partitions: number;
  replicationFactor: number;
  retentionMs?: number;
}

export interface UpdateTopicRequest {
  partitions?: number;
  retentionMs?: number;
}

/** Administración de Kafka vía API Gateway → BFF → kafka-admin-service (solo rol ADMIN). */
@Injectable({ providedIn: 'root' })
export class KafkaAdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/kafka-admin`;

  getTopics(): Observable<KafkaTopic[]> {
    return this.http.get<KafkaTopic[]>(`${this.base}/topics`);
  }

  createTopic(body: CreateTopicRequest): Observable<unknown> {
    return this.http.post(`${this.base}/topics`, body);
  }

  updateTopic(name: string, body: UpdateTopicRequest): Observable<unknown> {
    return this.http.patch(`${this.base}/topics/${encodeURIComponent(name)}`, body);
  }

  deleteTopic(name: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/topics/${encodeURIComponent(name)}`);
  }

  getConsumerGroups(): Observable<ConsumerGroup[]> {
    return this.http.get<ConsumerGroup[]>(`${this.base}/consumer-groups`);
  }
}
