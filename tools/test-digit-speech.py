"""Unit tests for short speech modes. No microphone or model needed."""
import base64
import io
from types import SimpleNamespace
import unittest
from unittest.mock import Mock
import wave

from lesson_speech import NoSpeech, Speech


class SpokenCount(unittest.TestCase):
    def setUp(self):
        self.worker = Speech()
        self.worker.stt_ready = True
        self.worker.listener = Mock()
        audio = io.BytesIO()
        with wave.open(audio, 'wb') as writer:
            writer.setparams((1, 2, 16000, 0, 'NONE', ''))
            writer.writeframes(bytes([1, 2]) * 8000)
        self.request = dict(op='transcribe', audio=base64.b64encode(audio.getvalue()).decode())

    def transcript(self, words, **options):
        self.worker.listener.transcribe.return_value = ([SimpleNamespace(text=words)], None)
        return self.worker.handle(dict(self.request, **options))['text']

    def test_digit_requires_an_entire_answer(self):
        for words in ('three cats', 'not 4', '4 or 5', '14', '4.5', '.5', '-2', '2 + 2', 'bye', 'four four', ''):
            with self.subTest(words=words), self.assertRaises(NoSpeech):
                self.transcript(words, digit=True)
        for n, word in enumerate('Zero One Two Three Four Five Six Seven Eight Nine'.split()):
            self.assertEqual(self.transcript(word+'!', digit=True), str(n))
            self.assertEqual(self.transcript(str(n)+'.', digit=True), str(n))

    def test_two_readings_keep_the_original(self):
        decode = self.worker.listener.transcribe
        first = ([SimpleNamespace(text='Cold P.')], None)
        other = ([SimpleNamespace(text='Code P.')], None)
        request = dict(self.request, language='en', topic='bike-counter')
        decode.side_effect = [first, other]
        self.assertEqual(self.worker.handle(request), {'text':'Cold P.', 'alternative':'Code P.'})
        self.assertNotIn('initial_prompt', decode.call_args_list[0].kwargs)
        self.assertEqual(decode.call_args.kwargs['initial_prompt'],
                         'Computing. A classroom discussion about a bicycle counter.')
        for result in (first, ([SimpleNamespace(text='cold p!')], None), RuntimeError()):
            decode.side_effect = [first, result]
            self.assertEqual(self.worker.handle(request), {'text':'Cold P.'})

    def test_alternative_preserves_codes_numbers_and_negation(self):
        decode = self.worker.listener.transcribe
        for first, other in [('P repeats', 'Q repeats'), ('P repeats', 'pee repeats'),
                             ('one row', 'two rows'), ('2 rows', '3 rows'),
                             ('P does not repeat', 'P repeats'), ('it doesn’t repeat', 'it repeats')]:
            decode.side_effect = [([SimpleNamespace(text=t)],None) for t in (first,other)]
            result = self.worker.handle(dict(self.request, language='en', topic='bike-counter'))
            self.assertEqual(result, {'text':first})

    def test_working_step_preserves_the_original_and_count(self):
        decode = self.worker.listener.transcribe
        for first, other, offer in [
                ('10 Panels', 'Ten pennies.', True), ('13 Cubs.', 'Thirteen cubes.', True),
                ('Nine paners', 'Nine pennies.', True), ('14 cubs.', '14 cubs.', False),
                ('Twenty-five panels', '25 pennies.', True), ('Thirty cups', 'Three cubes.', False),
                ('10 panels', '10 cubes.', False), ('14 cubs', '14 cubes or 15', False),
                ('10 panels', 'Not ten pennies.', False), ('14 cubs', '14 cubes?', False)]:
            decode.reset_mock()
            decode.side_effect = [([SimpleNamespace(text=t)],None) for t in (first,other)]
            result = self.worker.handle(dict(self.request, language='en', topic='maths-step'))
            self.assertEqual(result, dict(text=first, **({'alternative':other} if offer else {})))
            self.assertEqual(decode.call_count, 2)
            self.assertNotIn('initial_prompt', decode.call_args_list[0].kwargs)
            self.assertEqual(decode.call_args.kwargs['initial_prompt'],
                             'Mathematics. Counting coins, pennies, cubes and cubic feet.')

    def test_no_second_guess_for_statements_or_unrelated_speech(self):
        for text in ['Not ten pennies', '14 cubs?', 'I got him', '10 panels or 11', '10',
                     '-10 panels', '10.5 panels', '010 panels', '10 pounds', '14 cubes',
                     'thirty cubic feet', 'ten pence', '13 books', 'I count 14 cubs']:
            self.worker.listener.transcribe.reset_mock()
            self.transcript(text, language='en', topic='maths-step')
            self.assertEqual(self.worker.listener.transcribe.call_count, 1, text)

    def test_long_recording_skips_second_pass(self):
        longer = io.BytesIO()
        with wave.open(longer, 'wb') as writer:
            writer.setparams((1, 2, 16000, 0, 'NONE', ''))
            writer.writeframes(bytes([1, 2]) * (12 * 16000 + 1))
        self.transcript('A longer explanation', language='en', topic='bike-counter',
                        audio=base64.b64encode(longer.getvalue()).decode())
        self.assertEqual(self.worker.listener.transcribe.call_count, 1)

    def test_topic_does_not_cross_modes(self):
        for options in ({'topic':'bike-counter'}, {'language':'en','topic':'other'},
                        {'language':'en','topic':'bike-counter','digit':True}):
            decode = self.worker.listener.transcribe
            decode.reset_mock()
            self.transcript('two', **options)
            self.assertEqual(decode.call_count, 1)

    def test_open_speech_does_not_inherit_a_digit_cue(self):
        self.transcript('four', digit=True)
        args = self.worker.listener.transcribe.call_args.kwargs
        self.assertEqual(args['language'], 'en')
        self.assertIn('initial_prompt', args)
        for options in ({}, {'digit':'true'}, {'language':'en'}):
            self.assertEqual(self.transcript('Four plus two.', **options), 'Four plus two.')
            args = self.worker.listener.transcribe.call_args.kwargs
            self.assertNotIn('initial_prompt', args)
            self.assertNotIn('max_new_tokens', args)
            self.assertEqual(args['language'], options.get('language'))


if __name__ == '__main__':
    unittest.main()
