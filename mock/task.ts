import { Request, Response } from 'express';

const tasks = [
  {
    id: '1',
    name: 'Task 1',
    description: 'draft',
    created_at: new Date('2023-06-20T08:52:01Z'),
    updated_at: new Date('2023-08-31T21:05:10Z'),
    input_file_id: '2',
    config_id: '3',
    state: 'CREATED',
    type: '3D_BI_PLANE',
    progress: null,
  },
  {
    id: '2',
    name: 'Task 2',
    description: '',
    created_at: new Date('2023-08-20T08:52:01Z'),
    updated_at: new Date('2023-09-28T21:05:10Z'),
    input_file_id: '4',
    config_id: '10',
    state: 'SUBMITTED',
    type: '3D_SINGLE_PLANE',
    progress: null,
  },
  {
    id: '3',
    name: 'Task 3',
    description: '',
    created_at: new Date('2023-10-05T16:37:52Z'),
    updated_at: new Date('2023-10-06T17:45:32Z'),
    input_file_id: '5',
    config_id: '2',
    state: 'PENDING',
    type: '3D_BI_PLANE',
    progress: null,
  },
  {
    id: '4',
    name: 'Task 4',
    description: 'Membrane Protein Clustering in Bacteria',
    created_at: new Date('2023-10-02T16:37:52Z'),
    updated_at: new Date('2023-10-03T17:45:32Z'),
    input_file_id: '5',
    config_id: '2',
    state: 'RUNNABLE',
    type: '2D',
    progress: null,
  },
  {
    id: '5',
    name: 'Task 5',
    description: 'Mapping the Distribution of Mitochondrial Proteins',
    created_at: new Date('2023-06-15T08:52:01Z'),
    updated_at: new Date('2023-08-31T21:05:50Z'),
    input_file_id: '12',
    config_id: '9',
    state: 'STARTING',
    type: '2D',
    progress: null,
  },
  {
    id: '6',
    name: 'Task 6',
    description: 'Mapping the Distribution of Mitochondrial Proteins',
    created_at: new Date('2023-08-20T09:30:51Z'),
    updated_at: new Date('2023-08-23T08:25:15Z'),
    input_file_id: '1',
    config_id: '2',
    state: 'RUNNING',
    type: '3D_BI_PLANE',
    progress: 50,
  },
  {
    id: '7',
    name: 'Task 7',
    description: 'Synaptic Vesicle Proteins in Neurons',
    created_at: new Date('2023-07-15T11:45:23Z'),
    updated_at: new Date('2023-09-03T07:57:09Z'),
    input_file_id: '3',
    config_id: '2',
    state: 'SUCCEEDED',
    type: '3D_SINGLE_PLANE',
    progress: 100,
  },
  {
    id: '8',
    name: 'Task 8',
    description: 'Some Failed Task',
    created_at: new Date('2023-10-05T16:37:52Z'),
    updated_at: new Date('2023-10-06T17:45:32Z'),
    input_file_id: '5',
    config_id: '2',
    state: 'FAILED',
    type: '3D_SINGLE_PLANE',
    progress: 80,
  },
  {
    id: '9',
    name: 'Task 9',
    description: 'Simulated filaments',
    created_at: new Date('2023-10-05T16:37:52Z'),
    updated_at: new Date('2023-10-06T17:45:32Z'),
    input_file_id: '5',
    config_id: '2',
    state: 'SUCCEEDED',
    type: '2D',
    progress: 100,
  },
  {
    id: '10',
    name: 'Task 10',
    description: 'Simulated grades with labels',
    created_at: new Date('2023-10-05T16:37:52Z'),
    updated_at: new Date('2023-10-06T17:45:32Z'),
    input_file_id: '5',
    config_id: '2',
    state: 'SUCCEEDED',
    type: 'resnet50',
    progress: 100,
  },
  {
    id: '11',
    name: 'Task 11',
    description: 'Simulated grades without labels',
    created_at: new Date('2023-10-05T16:37:52Z'),
    updated_at: new Date('2023-10-06T17:45:32Z'),
    input_file_id: '5',
    config_id: '2',
    state: 'SUCCEEDED',
    type: 'resnet50',
    progress: 100,
  },
];

/** Simulated localizations along curved filaments, in the format of the 2D Gaussian algorithm. */
const simulateTwoDGaussian = (count: number) => {
  const noise = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.04;
  const rows = ['x,y,sub_x,sub_y,frame,LLR,intensity,background'];
  for (let i = 0; i < count; i++) {
    const filament = i % 24;
    const t = Math.random() * 25;
    const x = t + noise();
    const y = filament + 1.5 * Math.sin(t / 4 + filament * 0.7) + noise();
    const intensity = 400 - 900 * Math.log(1 - Math.random());
    const frame = Math.floor((i / count) * 5000);
    rows.push([x, y, 0.5, 0.5, frame, 40, intensity, 5].join(','));
  }
  return rows.join('\n') + '\n';
};

export default {
  'GET /api/tasks': (req: Request, res: Response, u: string) => {
    const userTasks = tasks;
    const result = {
      data: userTasks,
      total: userTasks.length,
    };

    return res.json(result);
  },
  'GET /api/tasks/:id/output/coordinates.csv': (req: Request, res: Response, u: string) => {
    const file = req.params.id === '9' ? 'two_d_gaussian.csv' : 'coordinates.csv';
    const result = {
      url: `http://${req.headers.host}/mock/${file}`,
    };

    return res.json(result);
  },
  'GET /mock/two_d_gaussian.csv': (req: Request, res: Response) => {
    res.type('text/csv').send(simulateTwoDGaussian(100_000));
  },
};
