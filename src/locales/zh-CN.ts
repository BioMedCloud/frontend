import { flattenMessages } from './utils';
import algorithms from './zh-CN/algorithms';
import common from './zh-CN/common';
import component from './zh-CN/component';
import error from './zh-CN/error';
import menu from './zh-CN/menu';
import pages from './zh-CN/pages';
import pwa from './zh-CN/pwa';
import settingDrawer from './zh-CN/settingDrawer';

export const zhCN = {
  'navBar.lang': '语言',
  'layout.user.link.help': '帮助',
  'layout.user.link.privacy': '隐私',
  'layout.user.link.terms': '条款',
  'layout.actions.tutorial': '教程',
  'app.copyright.produced': 'BioMedCloud',
  'app.preview.down.block': '下载此页面到本地项目',
  'app.welcome.link.fetch-blocks': '获取全部区块',
  'app.welcome.link.block-list': '基于 block 开发，快速构建标准页面',
  algorithms,
  common,
  component,
  error,
  menu,
  pages,
  ...pwa,
  ...settingDrawer,
};

export default flattenMessages(zhCN);
