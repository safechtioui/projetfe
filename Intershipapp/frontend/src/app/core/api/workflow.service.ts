import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { StageUpdateRequest } from '../models/stage';

export type CamundaTask = {
  id: string;
  name: string;
  definitionKey: string;
  assignee?: string | null;
  created?: string | null;
  candidatureId?: number | null;
};

@Injectable({ providedIn: 'root' })
export class WorkflowService {
  private base = '/api/workflows';

  constructor(private http: HttpClient) {}

  listTasks(candidatureId: number): Observable<CamundaTask[]> {
    return this.http.get<CamundaTask[]>(`${this.base}/tasks`, {
      params: { candidatureId },
    });
  }

  listAllTasks(): Observable<CamundaTask[]> {
    return this.http.get<CamundaTask[]>(`${this.base}/tasks/all`);
  }

  completeDecisionTask(taskId: string, decision: 'ACCEPTEE' | 'REJETEE') {
    return this.http.post<void>(`${this.base}/tasks/${taskId}/complete`, { decision });
  }

  completeStageTask(taskId: string, dto: StageUpdateRequest) {
    return this.http.post<void>(`${this.base}/tasks/${taskId}/complete-stage`, dto);
  }
}
