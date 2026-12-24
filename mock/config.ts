import { Request, Response } from 'express';
import mockjs from 'mockjs';

const configs = mockjs.mock({
  'array|10': [
    {
      id: '@id',
      name: '@title',
      description: '@sentence',
      type: '@pick(["2D", "3D_SINGLE_PLANE", "3D_BI_PLANE"])',
      owner_id: '1',
    },
  ],
});

function getConfigs(req: Request, res: Response, u: string) {
  const ownedConfigs = configs.array.map((item) => {
    const { owner_id, ...rest } = item;
    return rest;
  });

  const result = {
    data: ownedConfigs,
    total: ownedConfigs.length,
  };

  return res.json(result);
}

function createConfig(req: Request, res: Response, u: string) {
  const configFields = req.body;
  const result = {};

  configs.array.unshift({
    ...mockjs.mock({
      id: '@id',
    }),
    owner_id: 1,
    ...configFields,
  });

  return res.json(result);
}

function deleteConfig(req: Request, res: Response, u: string, b: Request) {
  const id = req.params.id;
  const result = {};

  configs.array = configs.array.filter((item) => item.id !== id);
  return res.json(result);
}

function updateConfig(req: Request, res: Response, u: string) {
  const id = req.params.id;
  const configFields = req.body;
  const result = {};

  configs.array = configs.array.map((item) => {
    if (item.id === id) {
      return {
        id: id,
        owner_id: 1,
        ...configFields,
      };
    }
    return item;
  });
  return res.json(result);
}

export default {
  'GET /api/configs': getConfigs,
  'POST /api/configs': createConfig,
  // use `:foo` to define a route parameter named "foo", see https://expressjs.com/en/guide/routing.html#route-paths
  'DELETE /api/configs/:id': deleteConfig,
  'PUT /api/configs/:id': updateConfig,
};
