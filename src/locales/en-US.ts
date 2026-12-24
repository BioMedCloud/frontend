import algorithms from './en-US/algorithms';
import common from './en-US/common';
import component from './en-US/component';
import error from './en-US/error';
import menu from './en-US/menu';
import pages from './en-US/pages';
import pwa from './en-US/pwa';
import settingDrawer from './en-US/settingDrawer';
import { flattenMessages } from './utils';

export const enUS = {
  'navBar.lang': 'Languages',
  'layout.user.link.help': 'Help',
  'layout.user.link.privacy': 'Privacy',
  'layout.user.link.terms': 'Terms',
  'layout.actions.tutorial': 'Tutorial',
  'app.copyright.produced': 'BioMedCloud',
  'app.preview.down.block': 'Download this page to your local project',
  'app.welcome.link.fetch-blocks': 'Get all block',
  'app.welcome.link.block-list': 'Quickly build standard, pages based on `block` development',
  algorithms,
  common,
  component,
  error,
  menu,
  pages,
  ...pwa,
  ...settingDrawer,
};

export default flattenMessages(enUS);
