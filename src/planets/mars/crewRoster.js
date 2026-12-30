import adityaFrame from './assets/crew/processed/framed/aditya-katare.webp'
import aryanKhadeFrame from './assets/crew/processed/framed/aryan-khade.webp'
import sarthakFrame from './assets/crew/processed/framed/sarthak-gapate.webp'
import ruturajFrame from './assets/crew/processed/framed/ruturaj.webp'
import mayankFrame from './assets/crew/processed/framed/mayank-anand.webp'
import aryanDurgudeFrame from './assets/crew/processed/framed/aryan-durgude.webp'
import mrugeshFrame from './assets/crew/processed/framed/mrugesh-kulkarni.webp'
import prayagFrame from './assets/crew/processed/framed/prayag-lohakare.webp'
import pruthviFrame from './assets/crew/processed/framed/pruthvi-gangapure.webp'
import sanskarFrame from './assets/crew/processed/framed/sanskar-dhonde.webp'
import saraFrame from './assets/crew/processed/framed/sara-tamboli.webp'
import arnavFrame from './assets/crew/processed/framed/arnav-agarwal.webp'
import sauravFrame from './assets/crew/processed/framed/saurav.webp'
import anshFrame from './assets/crew/processed/framed/ansh-gurudatta.webp'
import viralFrame from './assets/crew/processed/framed/viral-dhengle.webp'
import vipulFrame from './assets/crew/processed/framed/vipul-bangar.webp'
import varadFrame from './assets/crew/processed/framed/varad-nangare.webp'
import tejasFrame from './assets/crew/processed/framed/tejas-moghe.webp'
import aditiFrame from './assets/crew/processed/framed/aditi-kadlag.webp'
import aryaanFrame from './assets/crew/processed/framed/aryaan-antarkar.webp'
import raghuFrame from './assets/crew/processed/framed/raghav-kumar.webp'
import raghavDeoFrame from './assets/crew/processed/framed/raghav-deo.webp'
import anandFrame from './assets/crew/processed/framed/anand-nair.webp'
import adityaBhujbalFrame from './assets/crew/processed/framed/aditya-bhujbal.webp'
import shubhamFrame from './assets/crew/processed/framed/shubham-jadhav.webp'

const portrait = (id, name, role, frameImage, options = {}) => ({
  id,
  name,
  role,
  frameImage,
  cutoutImage: options.cutoutImage,
  facePosition: options.facePosition ?? '50% 35%',
  cutoutPosition: options.cutoutPosition ?? '50% 100%',
  cutoutScale: options.cutoutScale ?? 1,
  portraitScale: options.portraitScale ?? options.cutoutScale ?? 1,
  accent: options.accent ?? 'mars',
})

export const crewMembers = {
  core: [
    portrait('aditya-katare', 'Aditya Katare', 'President', adityaFrame, { accent: 'lead' }),
    portrait('aryan-khade', 'Aryan Khade', 'Vice President', aryanKhadeFrame, { facePosition: '50% 38%', accent: 'lead' }),
    portrait('sarthak-gapate', 'Sarthak Gapate', 'Secretary', sarthakFrame, { facePosition: '50% 35%' }),
    portrait('ruturaj', 'Ruturaj', 'Event Coordinator', ruturajFrame, { facePosition: '50% 28%' }),
    portrait('mayank-anand', 'Mayank Anand', 'PRO', mayankFrame, { facePosition: '50% 24%' }),
    portrait('aryan-durgude', 'Aryan Durgude', 'Creative Director', aryanDurgudeFrame, { facePosition: '50% 31%' }),
  ],
  cloud: [
    portrait('mrugesh-kulkarni', 'Mrugesh Kulkarni', 'Head', mrugeshFrame, { facePosition: '50% 25%' }),
    portrait('prayag-lohakare', 'Prayag Lohakare', 'Co-Head', prayagFrame, { facePosition: '50% 26%' }),
    portrait('pruthvi-gangapure', 'Pruthvi Gangapure', 'Co-Head', pruthviFrame, { facePosition: '50% 25%' }),
  ],
  app: [
    portrait('sanskar-dhonde', 'Sanskar Dhonde', 'Head', sanskarFrame, { facePosition: '50% 28%' }),
    portrait('sara-tamboli', 'Sara Tamboli', 'Co-Head', saraFrame, { facePosition: '50% 27%' }),
    portrait('arnav-agarwal', 'Arnav Agarwal', 'Co-Head', arnavFrame, { facePosition: '50% 23%' }),
  ],
  operations: [
    portrait('aditi-kadlag', 'Aditi Kadlag', 'Head', aditiFrame, { facePosition: '50% 29%', portraitScale: 1.08, accent: 'lead' }),
    portrait('varad-nangare', 'Varad Nangare', 'Co-Head', varadFrame, { facePosition: '50% 36%', portraitScale: 1.65 }),
    portrait('vipul-bangar', 'Vipul Bangar', 'Co-Head', vipulFrame, { facePosition: '50% 27%', portraitScale: 1.04 }),
    portrait('aryaan-antarkar', 'Aryaan Antarkar', 'Co-Head', aryaanFrame, { facePosition: '50% 25%', portraitScale: 1.48 }),
  ],
  pno: [
    portrait('shubham-jadhav', 'Shubham Jadhav', 'Head', shubhamFrame, { facePosition: '50% 22%', portraitScale: 1.1, accent: 'lead' }),
    portrait('tejas-moghe', 'Tejas Moghe', 'Co-Head', tejasFrame, { facePosition: '50% 25%', portraitScale: 1.04 }),
    portrait('viral-dhengle', 'Viral Dhengle', 'Co-Head', viralFrame, { facePosition: '50% 22%', portraitScale: 1.14 }),
    portrait('ansh-gurudatta', 'Ansh Gurudatta', 'Co-Head', anshFrame, { facePosition: '50% 24%', portraitScale: 1.08 }),
    portrait('saurav', 'Saurav', 'Co-Head', sauravFrame, { facePosition: '50% 28%', portraitScale: 1.14 }),
  ],
  aiml: [
    portrait('raghav-kumar', 'Raghav Kumar', 'Head', raghuFrame, { facePosition: '50% 25%', portraitScale: 1.22, accent: 'lead' }),
    portrait('raghav-deo', 'Raghav Deo', 'Co-Head', raghavDeoFrame, { facePosition: '50% 27%', portraitScale: 1.08 }),
    portrait('anand-nair', 'Anand Nair', 'Co-Head', anandFrame, { facePosition: '50% 28%', portraitScale: 1.12 }),
    portrait('aditya-bhujbal', 'Aditya Bhujbal', 'Co-Head', adityaBhujbalFrame, { facePosition: '50% 26%', portraitScale: 1.42 }),
  ],
}
