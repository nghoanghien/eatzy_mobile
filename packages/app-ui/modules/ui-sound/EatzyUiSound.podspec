# Here and not in `ios`, so that it reaches the files of Android: both play the same ones.
Pod::Spec.new do |s|
  s.name           = 'EatzyUiSound'
  s.version        = '1.0.0'
  s.summary        = 'Short sounds that answer a tap'
  s.license        = 'UNLICENSED'
  s.author         = 'Eatzy'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.4'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = 'ios/**/*.swift'
  s.resource_bundles = { 'EatzyUiSound' => ['android/src/main/res/raw/*.wav'] }
end
